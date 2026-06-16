// app/notifications/layout.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AppProvider from '@/components/providers/AppProvider'

export default async function NotificationsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return (
    <AppProvider>
      <div className="flex min-h-screen">
        <main className="flex-1">{children}</main>
      </div>
    </AppProvider>
  )
}