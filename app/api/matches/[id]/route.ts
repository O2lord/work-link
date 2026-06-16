import { NextRequest } from 'next/server'
import {
  getAuthProfile,
  requireAdmin,
  ok,
  badRequest,
  forbidden,
  notFound,
  dbError,
} from '@/lib/api'

const VALID_STATUSES = ['active', 'paused', 'terminated']

/**
 * GET /api/matches/[id]
 *
 * Admin: any match.
 * Owner / Worker: only their own match.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise <{ id: string }> }
) {
  const id = await params
  const result = await getAuthProfile()
  if (!('profile' in result)) return result
  const { profile, supabase } = result

  const { data, error } = await supabase
    .from('matches')
    .select(
      `
      *,
      owner:profiles!matches_owner_id_fkey(id, full_name, country, phone),
      worker:profiles!matches_worker_id_fkey(id, full_name, country, phone),
      contracts(
        id, hourly_rate, weekly_hours, payment_day, start_date, status,
        daily_logs(id, log_date, hours_worked, status, submitted_at),
        payments(id, payment_date, gross_amount, worker_share, owner_share, platform_fee, status)
      )
    `
    )
    .eq('id', id)
    .single()

  if (error || !data) return notFound('Match not found')

  // Non-admins can only see their own match
  if (profile.role !== 'admin') {
    const isOwner = data.owner_id === profile.id
    const isWorker = data.worker_id === profile.id
    if (!isOwner && !isWorker) return forbidden()
  }

  return ok(data)
}

/**
 * PATCH /api/matches/[id]
 *
 * Admin only. Updates match status and syncs the contract status accordingly.
 * Body: { status: 'active' | 'paused' | 'terminated' }
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise <{ id: string }> }
) {
  const id = await params
  const result = await requireAdmin()
  if (!('profile' in result)) return result
  const { supabase } = result

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return badRequest('Invalid JSON body')
  }

  const { status } = body

  if (!status || !VALID_STATUSES.includes(status as string)) {
    return badRequest(`status must be one of: ${VALID_STATUSES.join(', ')}`)
  }

  // Confirm match exists
  const { data: existing } = await supabase
    .from('matches')
    .select('id, contracts(id)')
    .eq('id', id)
    .single()

  if (!existing) return notFound('Match not found')

  // Update match status
  const { data: match, error: matchError } = await supabase
    .from('matches')
    .update({ status })
    .eq('id', id)
    .select()
    .single()

  if (matchError) return dbError(matchError)

  // Mirror status to the contract
  const contracts = Array.isArray(existing.contracts)
    ? existing.contracts
    : existing.contracts
    ? [existing.contracts]
    : []

  if (contracts.length > 0) {
    await supabase
      .from('contracts')
      .update({ status })
      .in(
        'id',
        contracts.map((c: { id: string }) => c.id)
      )
  }

  return ok(match)
}