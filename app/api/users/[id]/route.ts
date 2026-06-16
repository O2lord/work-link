import { NextRequest } from 'next/server'
import {
  getAuthProfile,
  requireAdmin,
  ok,
  forbidden,
  notFound,
  badRequest,
  dbError,
} from '@/lib/api'

const VALID_STATUSES = ['pending', 'approved', 'rejected', 'suspended']

/**
 * GET /api/users/[id]
 *
 * Admin can fetch any profile.
 * Owners and workers can only fetch their own.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise <{ id: string }> }
) {
  const { id } = await params
  const result = await getAuthProfile()
  if (!('profile' in result)) return result
  const { profile, supabase } = result

  // Non-admins can only read their own profile
  if (profile.role !== 'admin' && profile.id !== id) {
    return forbidden()
  }

  const { data, error } = await supabase
    .from('profiles')
    .select(
      `
      *,
      intake_forms(*),
      matches_as_owner:matches!matches_owner_id_fkey(
        id, status, matched_on,
        worker:profiles!matches_worker_id_fkey(id, full_name, country),
        contracts(id, hourly_rate, weekly_hours, status, start_date)
      ),
      matches_as_worker:matches!matches_worker_id_fkey(
        id, status, matched_on,
        owner:profiles!matches_owner_id_fkey(id, full_name, country),
        contracts(id, hourly_rate, weekly_hours, status, start_date)
      )
    `
    )
    .eq('id', id)
    .single()

  if (error || !data) return notFound('User not found')

  return ok(data)
}

/**
 * PATCH /api/users/[id]
 *
 * Admin only. Updates a user's status.
 * Body: { status: 'approved' | 'rejected' | 'suspended' | 'pending' }
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise <{ id: string }> }
) {
  const { id } = await params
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

  // Make sure the target user exists and is not an admin
  const { data: target } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', id)
    .single()

  if (!target) return notFound('User not found')
  if (target.role === 'admin') return forbidden('Cannot modify admin users')

  const { data, error } = await supabase
    .from('profiles')
    .update({ status })
    .eq('id', id)
    .select()
    .single()

  if (error) return dbError(error)

  return ok(data)
}