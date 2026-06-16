import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const PUBLIC_PATHS = ['/', '/login', '/signup', '/pending', '/rejected']

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Pass through public routes immediately
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, status')
    .eq('id', user.id)
    .single()

  if (!profile) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Status-based guards
  if (profile.status === 'suspended') {
    return NextResponse.redirect(new URL('/pending', request.url))
  }
  if (profile.status === 'rejected') {
    return NextResponse.redirect(new URL('/rejected', request.url))
  }

  // Root redirect → role dashboard
  if (pathname === '/') {
    const dashboardMap: Record<string, string> = {
      owner: '/owner/dashboard',
      worker: '/worker/dashboard',
      admin: '/admin/dashboard',
      account_manager: '/account_manager/dashboard',
    }
    const dest = dashboardMap[profile.role]
    if (dest) return NextResponse.redirect(new URL(dest, request.url))
  }

  // Role-based route guards
  const roleRouteMap: Record<string, string> = {
    '/owner': 'owner',
    '/worker': 'worker',
    '/admin': 'admin',
    '/account_manager': 'account_manager',
  }

  for (const [route, role] of Object.entries(roleRouteMap)) {
    if (pathname.startsWith(route) && profile.role !== role) {
      return NextResponse.redirect(new URL('/unauthorized', request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}