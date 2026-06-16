import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import NavHeader from '@/components/NavHeader'
import AppProvider from "@/components/providers/AppProvider";

export default async function WorkerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, status, full_name')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'worker') redirect('/unauthorized')
  if (profile.status === 'pending') redirect('/pending')
  if (profile.status === 'rejected') redirect('/rejected')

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