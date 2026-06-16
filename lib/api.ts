import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import type { Profile, Role } from '@/types'

// ─── Standard JSON responses ─────────────────────────────────────────────────

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status })
}

export function created(data: unknown) {
  return NextResponse.json(data, { status: 201 })
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 })
}

export function unauthorized(message = 'Unauthorized') {
  return NextResponse.json({ error: message }, { status: 401 })
}

export function forbidden(message = 'Forbidden') {
  return NextResponse.json({ error: message }, { status: 403 })
}

export function notFound(message = 'Not found') {
  return NextResponse.json({ error: message }, { status: 404 })
}

export function serverError(message = 'Internal server error') {
  return NextResponse.json({ error: message }, { status: 500 })
}

export function dbError(error: { message: string }) {
  return NextResponse.json({ error: error.message }, { status: 500 })
}

// ─── Auth helpers ─────────────────────────────────────────────────────────────

/**
 * Returns the authenticated user's profile, or a NextResponse error.
 * Usage:
 *   const result = await getAuthProfile()
 *   if (result instanceof NextResponse) return result
 *   const { user, profile } = result
 */
export async function getAuthProfile(): Promise<
  { user: { id: string; email?: string }; profile: Profile; supabase: Awaited<ReturnType<typeof createClient>> } | NextResponse
> {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) return unauthorized()

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) return unauthorized('Profile not found')

  return { user, profile, supabase }
}

/**
 * Requires a specific role. Returns 403 if the user doesn't match.
 */
export async function requireRole(
  role: Role | Role[]
): Promise<
  { user: { id: string; email?: string }; profile: Profile; supabase: Awaited<ReturnType<typeof createClient>> } | NextResponse
> {
  const result = await getAuthProfile()
  if (result instanceof NextResponse) return result

  const roles = Array.isArray(role) ? role : [role]
  if (!roles.includes(result.profile.role as Role)) {
    return forbidden(`Requires role: ${roles.join(' or ')}`)
  }

  return result
}

/**
 * Requires the admin role specifically.
 */
export async function requireAdmin() {
  return requireRole('admin')
}

// ─── Pagination helper ────────────────────────────────────────────────────────

export function getPagination(searchParams: URLSearchParams) {
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '20')))
  const from = (page - 1) * limit
  const to = from + limit - 1
  return { page, limit, from, to }
}