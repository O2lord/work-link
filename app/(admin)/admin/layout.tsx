import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AppProvider from '@/components/providers/AppProvider';

export default async function AdminLayout({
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

  if (!profile || profile.role !== 'admin') redirect('/unauthorized')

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