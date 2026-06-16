"use client"
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export const ROLE_DASHBOARD_MAP: Record<string, string> = {
  owner: '/owner/dashboard',
  worker: '/worker/dashboard',
  admin: '/admin/dashboard',
  account_manager: '/account_manager/dashboard',
}

/**
 * Fetches the current user's role and redirects to their dashboard.
 * Does nothing until `enabled` is true (e.g. right after a successful signup).
 * @param enabled - whether the redirect logic should run
 * @param fallback - where to redirect if no user is found (default: '/login')
 */
export function useRoleRedirect(enabled: boolean = true, fallback = '/login') {
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    if (!enabled) return

    async function redirect() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.replace(fallback)
        return
      }

      // Wait for the DB trigger to finish writing the profile row
      await new Promise((res) => setTimeout(res, 800))

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

      const destination = profile?.role && ROLE_DASHBOARD_MAP[profile.role]

      if (destination) {
        router.replace(destination)
      }
    }

    redirect()
  }, [enabled])
}