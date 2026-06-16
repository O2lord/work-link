'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { LoadingSpinner } from '@/components/ui'
import AppProvider from '@/components/providers/AppProvider'

const supabase = createClient()

export default function AccountManagerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    async function guard() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace('/login'); return }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, status')
        .eq('id', user.id)
        .single()

      if (!profile || profile.role !== 'account_manager') {
        router.replace('/unauthorized')
        return
      }
      if (profile.status !== 'approved') {
        router.replace('/pending')
        return
      }
      setChecking(false)
    }
    guard()
  }, [router])

  if (checking) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <AppProvider>
      <div className="flex min-h-screen">
        <main className="flex-1">
          {children}
        </main>
      </div>
    </AppProvider>
  )
}