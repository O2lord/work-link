import { NextRequest } from 'next/server'
import {
  getAuthProfile,
  requireAdmin,
  ok,
  created,
  badRequest,
  forbidden,
  dbError,
} from '@/lib/api'

/**
 * GET /api/intake
 *
 * Owner: returns their own intake form.
 * Admin: returns all intake forms (with owner profile joined).
 */
export async function GET(request: NextRequest) {
  const result = await getAuthProfile()
  if (!('profile' in result)) return result
  const { profile, supabase } = result

  if (profile.role === 'admin') {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')

    let query = supabase
      .from('intake_forms')
      .select('*, owner:profiles!intake_forms_user_id_fkey(id, full_name, country, status)')
      .order('submitted_at', { ascending: false })

    if (userId) query = query.eq('user_id', userId)

    const { data, error } = await query
    if (error) return dbError(error)
    return ok(data)
  }

  if (profile.role !== 'owner') {
    return forbidden('Only owners can submit intake forms')
  }

  // Owner fetches their own form
  const { data, error } = await supabase
    .from('intake_forms')
    .select('*')
    .eq('user_id', profile.id)
    .single()

  if (error && error.code !== 'PGRST116') return dbError(error) // PGRST116 = no rows found
  return ok(data ?? null)
}

/**
 * POST /api/intake
 *
 * Owner only. Creates or replaces their intake form (upsert).
 *
 * Body:
 *   account_type       string  required
 *   account_details    string  optional
 *   location_nigeria   string  required
 *   weekly_tasks       string  optional
 *   expected_earnings  number  optional
 */
export async function POST(request: NextRequest) {
  const result = await getAuthProfile()
  if (!('profile' in result)) return result
  const { profile, supabase } = result

  if (profile.role !== 'owner') {
    return forbidden('Only owners can submit intake forms')
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return badRequest('Invalid JSON body')
  }

  const { account_type, account_details, location_nigeria, weekly_tasks, expected_earnings } = body

  if (!account_type || typeof account_type !== 'string') {
    return badRequest('account_type is required')
  }
  if (!location_nigeria || typeof location_nigeria !== 'string') {
    return badRequest('location_nigeria is required')
  }
  if (
    expected_earnings !== undefined &&
    expected_earnings !== null &&
    typeof expected_earnings !== 'number'
  ) {
    return badRequest('expected_earnings must be a number')
  }

  // Upsert — one form per user
  const { data: existing } = await supabase
    .from('intake_forms')
    .select('id')
    .eq('user_id', profile.id)
    .single()

  const payload = {
    user_id: profile.id,
    account_type: account_type as string,
    account_details: (account_details as string) ?? null,
    location_nigeria: location_nigeria as string,
    weekly_tasks: (weekly_tasks as string) ?? null,
    expected_earnings: (expected_earnings as number) ?? null,
  }

  if (existing) {
    const { data, error } = await supabase
      .from('intake_forms')
      .update(payload)
      .eq('id', existing.id)
      .select()
      .single()

    if (error) return dbError(error)
    return ok(data)
  }

  const { data, error } = await supabase
    .from('intake_forms')
    .insert(payload)
    .select()
    .single()

  if (error) return dbError(error)
  return created(data)
}