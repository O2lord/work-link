import { NextRequest } from 'next/server'
import {
  getAuthProfile,
  ok,
  created,
  badRequest,
  forbidden,
  dbError,
  getPagination,
} from '@/lib/api'

/**
 * GET /api/logs
 *
 * Admin: all logs with worker + owner info joined, supports filtering.
 * Worker: only their own logs.
 * Owner: logs for their active contract.
 *
 * Query params:
 *   contract_id   filter by contract (admin / owner)
 *   status        filter by log status
 *   from_date     ISO date string — earliest log_date inclusive
 *   to_date       ISO date string — latest log_date inclusive
 *   page, limit
 */
export async function GET(request: NextRequest) {
  const result = await getAuthProfile()
  if (!('profile' in result)) return result
  const { profile, supabase } = result

  const { searchParams } = new URL(request.url)
  const contractId = searchParams.get('contract_id')
  const status = searchParams.get('status')
  const fromDate = searchParams.get('from_date')
  const toDate = searchParams.get('to_date')
  const { from, to } = getPagination(searchParams)

  const baseSelect = `
    *,
    worker:profiles!daily_logs_worker_id_fkey(id, full_name),
    contract:contracts(
      id, hourly_rate,
      matches(
        owner_id,
        owner:profiles!matches_owner_id_fkey(id, full_name)
      )
    )
  `

  if (profile.role === 'admin') {
    let query = supabase
      .from('daily_logs')
      .select(baseSelect, { count: 'exact' })
      .order('submitted_at', { ascending: false })
      .range(from, to)

    if (contractId) query = query.eq('contract_id', contractId)
    if (status) query = query.eq('status', status)
    if (fromDate) query = query.gte('log_date', fromDate)
    if (toDate) query = query.lte('log_date', toDate)

    const { data, error, count } = await query
    if (error) return dbError(error)
    return ok({ data, count, from, to })
  }

  if (profile.role === 'worker') {
    let query = supabase
      .from('daily_logs')
      .select('*', { count: 'exact' })
      .eq('worker_id', profile.id)
      .order('log_date', { ascending: false })
      .range(from, to)

    if (status) query = query.eq('status', status)
    if (fromDate) query = query.gte('log_date', fromDate)
    if (toDate) query = query.lte('log_date', toDate)

    const { data, error, count } = await query
    if (error) return dbError(error)
    return ok({ data, count, from, to })
  }

  if (profile.role === 'owner') {
    // Find owner's active contract
    const { data: match } = await supabase
      .from('matches')
      .select('id, contracts(id)')
      .eq('owner_id', profile.id)
      .eq('status', 'active')
      .single()

    const contract = match?.contracts
    const cid = Array.isArray(contract) ? contract[0]?.id : (contract as { id: string } | null | undefined)?.id

    if (!cid) return ok({ data: [], count: 0 })

    let query = supabase
      .from('daily_logs')
      .select('*, worker:profiles!daily_logs_worker_id_fkey(id, full_name)', { count: 'exact' })
      .eq('contract_id', cid)
      .order('log_date', { ascending: false })
      .range(from, to)

    if (status) query = query.eq('status', status)
    if (fromDate) query = query.gte('log_date', fromDate)
    if (toDate) query = query.lte('log_date', toDate)

    const { data, error, count } = await query
    if (error) return dbError(error)
    return ok({ data, count, from, to })
  }

  return forbidden()
}

/**
 * POST /api/logs
 *
 * Worker only. Submits a daily log for their active contract.
 * One log per contract per calendar day is enforced at the DB level (unique constraint).
 *
 * Body:
 *   tasks_done    string  required
 *   hours_worked  number  optional
 *   log_date      string  optional  ISO date (defaults to today)
 */
export async function POST(request: NextRequest) {
  const result = await getAuthProfile()
  if (!('profile' in result)) return result
  const { profile, supabase } = result

  if (profile.role !== 'worker') {
    return forbidden('Only workers can submit daily logs')
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return badRequest('Invalid JSON body')
  }

  const { tasks_done, hours_worked, log_date } = body

  if (!tasks_done || typeof tasks_done !== 'string' || tasks_done.trim().length === 0) {
    return badRequest('tasks_done is required')
  }

  if (
    hours_worked !== undefined &&
    hours_worked !== null &&
    (typeof hours_worked !== 'number' || hours_worked <= 0 || hours_worked > 24)
  ) {
    return badRequest('hours_worked must be a number between 0 and 24')
  }

  const date = (log_date as string) ?? new Date().toISOString().split('T')[0]

  // Validate date format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return badRequest('log_date must be in YYYY-MM-DD format')
  }

  // Disallow future dates
  const today = new Date().toISOString().split('T')[0]
  if (date > today) {
    return badRequest('Cannot submit a log for a future date')
  }

  // Find the worker's active contract
  const { data: match } = await supabase
    .from('matches')
    .select('id, contracts(id, status)')
    .eq('worker_id', profile.id)
    .eq('status', 'active')
    .single()

  if (!match) return badRequest('No active match found. You must be matched before submitting logs.')

  const contract = Array.isArray(match.contracts) ? match.contracts[0] : match.contracts as { id: string; status: string } | null
  if (!contract) return badRequest('No active contract found')
  if (contract.status !== 'active') return badRequest('Contract is not active')

  // Check for duplicate log on the same date
  const { data: existing } = await supabase
    .from('daily_logs')
    .select('id')
    .eq('contract_id', contract.id)
    .eq('log_date', date)
    .single()

  if (existing) {
    return badRequest(`A log for ${date} has already been submitted`)
  }

  const { data, error } = await supabase
    .from('daily_logs')
    .insert({
      contract_id: contract.id,
      worker_id: profile.id,
      log_date: date,
      tasks_done: tasks_done.trim(),
      hours_worked: (hours_worked as number) ?? null,
      status: 'submitted',
    })
    .select()
    .single()

  if (error) return dbError(error)
  return created(data)
}