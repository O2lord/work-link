import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /api/auth/callback
 *
 * Supabase redirects here after email confirmation or OAuth sign-in.
 * We exchange the code for a session, then ensure the profile row
 * exists with the correct role from user metadata.
 *
 * The profile is normally created by a Postgres trigger on auth.users,
 * but this route acts as a safety net for cases where the trigger
 * hasn't fired yet or metadata needs syncing.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`)
  }

  const supabase = await createClient()

  // Exchange the auth code for a session
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

  if (exchangeError) {
    console.error('[auth/callback] code exchange failed:', exchangeError.message)
    return NextResponse.redirect(`${origin}/login?error=auth_failed`)
  }

  // Get the newly authenticated user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    return NextResponse.redirect(`${origin}/login?error=no_user`)
  }

  // Check if profile already exists
  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('id, role, status')
    .eq('id', user.id)
    .single()

  if (!existingProfile) {
    // Profile wasn't created by the trigger — create it now from user metadata
    const meta = user.user_metadata ?? {}
    const role = meta.role ?? 'owner' // default to owner if not specified

    const { error: insertError } = await supabase.from('profiles').insert({
      id: user.id,
      full_name: meta.full_name ?? user.email?.split('@')[0] ?? 'User',
      role,
      status: 'pending',
      phone: meta.phone ?? null,
      country: meta.country ?? null,
    })

    if (insertError) {
      console.error('[auth/callback] profile insert failed:', insertError.message)
      return NextResponse.redirect(`${origin}/login?error=profile_create_failed`)
    }

    // New user — send them to pending screen
    return NextResponse.redirect(`${origin}/pending`)
  }

  // Profile exists — route based on status and role
  if (existingProfile.status === 'pending') {
    return NextResponse.redirect(`${origin}/pending`)
  }

  if (existingProfile.status === 'rejected') {
    return NextResponse.redirect(`${origin}/rejected`)
  }

  const dashboardMap: Record<string, string> = {
    owner: '/owner/dashboard',
    worker: '/worker/dashboard',
    admin: '/admin/dashboard',
  }

  const destination = dashboardMap[existingProfile.role] ?? next
  return NextResponse.redirect(`${origin}${destination}`)
}