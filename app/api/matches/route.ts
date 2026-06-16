import { NextRequest } from 'next/server'
import {
  getAuthProfile,
  requireAdmin,
  ok,
  created,
  badRequest,
  forbidden,
  dbError,
  getPagination,
} from '@/lib/api'

/**
 * GET /api/matches
 *
 * Admin: all matches with joined profiles and contracts.
 * Owner / Worker: only their own match.
 *
 * Query params (admin only):
 *   status   filter by match status
 *   page, limit
 */
export async function GET(request: NextRequest) {
  const result = await getAuthProfile()
  if (!('profile' in result)) return result
  const { profile, supabase } = result

  const { searchParams } = new URL(request.url)
  const statusFilter = searchParams.get('status')
  const { from, to } = getPagination(searchParams)

  const joinedSelect = `
    *,
    owner:profiles!matches_owner_id_fkey(id, full_name, country, phone),
    worker:profiles!matches_worker_id_fkey(id, full_name, country, phone),
    contracts(id, hourly_rate, weekly_hours, payment_day, start_date, status)
  `

  if (profile.role === 'admin') {
    let query = supabase
      .from('matches')
      .select(joinedSelect, { count: 'exact' })
      .order('matched_on', { ascending: false })
      .range(from, to)

    if (statusFilter) query = query.eq('status', statusFilter)

    const { data, error, count } = await query
    if (error) return dbError(error)
    return ok({ data, count, from, to })
  }

  // Owner or Worker — return only their match
  const column = profile.role === 'owner' ? 'owner_id' : 'worker_id'

  const { data, error } = await supabase
    .from('matches')
    .select(joinedSelect)
    .eq(column, profile.id)
    .order('matched_on', { ascending: false })

  if (error) return dbError(error)
  return ok(data)
}

/**
 * POST /api/matches
 *
 * Admin only. Creates a match between an approved owner and an approved
 * worker, then automatically creates the associated contract.
 *
 * Body:
 *   owner_id      uuid  required
 *   worker_id     uuid  required
 *   hourly_rate   number  required  (15–18 USD)
 *   weekly_hours  number  optional  (default: 40)
 *   payment_day   string  optional  (default: 'wednesday')
 */
export async function POST(request: NextRequest) {
  const result = await requireAdmin()
  if (!('profile' in result)) return result
  const { profile: admin, supabase } = result

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return badRequest('Invalid JSON body')
  }

  const {
    owner_id,
    worker_id,
    hourly_rate,
    weekly_hours = 40,
    payment_day = 'wednesday',
  } = body

  // Validate required fields
  if (!owner_id || typeof owner_id !== 'string') return badRequest('owner_id is required')
  if (!worker_id || typeof worker_id !== 'string') return badRequest('worker_id is required')
  if (!hourly_rate || typeof hourly_rate !== 'number') return badRequest('hourly_rate is required')
  if (hourly_rate < 15 || hourly_rate > 18) return badRequest('hourly_rate must be between 15 and 18')

  // Validate owner exists and is approved
  const { data: owner } = await supabase
    .from('profiles')
    .select('id, role, status')
    .eq('id', owner_id)
    .single()

  if (!owner) return badRequest('Owner not found')
  if (owner.role !== 'owner') return badRequest('User is not an owner')
  if (owner.status !== 'approved') return badRequest('Owner is not approved')

  // Validate worker exists and is approved
  const { data: worker } = await supabase
    .from('profiles')
    .select('id, role, status')
    .eq('id', worker_id)
    .single()

  if (!worker) return badRequest('Worker not found')
  if (worker.role !== 'worker') return badRequest('User is not a worker')
  if (worker.status !== 'approved') return badRequest('Worker is not approved')

  // Check owner doesn't already have an active match
  const { data: existingOwnerMatch } = await supabase
    .from('matches')
    .select('id')
    .eq('owner_id', owner_id)
    .eq('status', 'active')
    .single()

  if (existingOwnerMatch) {
    return badRequest('Owner already has an active match')
  }

  // Check worker doesn't already have an active match
  const { data: existingWorkerMatch } = await supabase
    .from('matches')
    .select('id')
    .eq('worker_id', worker_id)
    .eq('status', 'active')
    .single()

  if (existingWorkerMatch) {
    return badRequest('Worker already has an active match')
  }

  // Create the match
  const { data: match, error: matchError } = await supabase
    .from('matches')
    .insert({
      owner_id,
      worker_id,
      status: 'active',
      matched_on: new Date().toISOString().split('T')[0],
      matched_by: admin.id,
    })
    .select()
    .single()

  if (matchError) return dbError(matchError)

  // Create the contract
  const { data: contract, error: contractError } = await supabase
    .from('contracts')
    .insert({
      match_id: match.id,
      hourly_rate,
      weekly_hours: weekly_hours as number,
      payment_day: payment_day as string,
      start_date: new Date().toISOString().split('T')[0],
      status: 'active',
    })
    .select()
    .single()

  if (contractError) {
    // Roll back the match if contract creation fails
    await supabase.from('matches').delete().eq('id', match.id)
    return dbError(contractError)
  }

  return created({ match, contract })
}