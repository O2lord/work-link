import { NextRequest } from 'next/server'
import { requireAdmin, ok, dbError, getPagination } from '@/lib/api'

/**
 * GET /api/users
 *
 * Admin only. Returns a paginated list of all non-admin profiles.
 *
 * Query params:
 *   role     filter by role: owner | worker
 *   status   filter by status: pending | approved | rejected | suspended
 *   page     page number (default: 1)
 *   limit    results per page (default: 20, max: 100)
 */
export async function GET(request: NextRequest) {
  const result = await requireAdmin()
  if ('status' in result && result.status !== undefined && !('profile' in result)) return result

  const auth = result as Exclude<typeof result, Response>
  const { supabase } = auth

  const { searchParams } = new URL(request.url)
  const role = searchParams.get('role')
  const status = searchParams.get('status')
  const { from, to } = getPagination(searchParams)

  let query = supabase
    .from('profiles')
    .select('*', { count: 'exact' })
    .neq('role', 'admin')
    .order('created_at', { ascending: false })
    .range(from, to)

  if (role) query = query.eq('role', role)
  if (status) query = query.eq('status', status)

  const { data, error, count } = await query

  if (error) return dbError(error)

  return ok({ data, count, from, to })
}