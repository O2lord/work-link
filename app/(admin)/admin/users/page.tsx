'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import FilterTabs from '@/components/ui/flitertabs'
import UserProfileModal from '@/components/admin/UserProfileModal'
import type { Profile, ProfileStatus } from '@/types'

const supabase = createClient()

type Filter = 'all' | 'pending' | 'approved' | 'rejected' | 'onboarding' | 'suspended'

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    pending:   { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    onboarding: { bg: 'var(--blue-light)',   color: 'var(--blue)' },
    approved:  { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    rejected:  { bg: '#fee2e2',              color: '#991b1b' },
    suspended: { bg: 'var(--surface-slate)', color: 'var(--foreground-muted)' },
  }
  const s = map[status] ?? { bg: 'var(--surface-muted)', color: 'var(--foreground-subtle)' }
  return (
    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full inline-block"
      style={{ background: s.bg, color: s.color }}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

// ── Action button ─────────────────────────────────────────────────────────────
function ActionBtn({
  onClick, disabled, variant, children,
}: {
  onClick: () => void
  disabled: boolean
  variant: 'emerald' | 'red' | 'neutral' | 'gold'
  children: React.ReactNode
}) {
  const styles = {
    emerald: { background: 'var(--emerald-light)', color: 'var(--emerald)',          border: '0.5px solid var(--emerald)' },
    red:     { background: '#fee2e2',              color: '#991b1b',                 border: '0.5px solid #fca5a5' },
    neutral: { background: 'var(--surface-muted)', color: 'var(--foreground-muted)', border: '0.5px solid var(--border)' },
    gold:    { background: 'var(--gold-light)',    color: 'var(--gold-dark)',         border: '0.5px solid var(--gold)' },
  }
  return (
    <button onClick={onClick} disabled={disabled}
      className="text-[11px] font-medium rounded-md px-2.5 py-1 transition-opacity disabled:opacity-40"
      style={styles[variant]}>
      {children}
    </button>
  )
}

// ── Role pill ─────────────────────────────────────────────────────────────────
function RolePill({ role }: { role: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    worker:          { bg: 'var(--surface-slate)', color: 'var(--foreground-muted)' },
    owner:           { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    account_manager: { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
  }
  const s = map[role] ?? { bg: 'var(--surface-muted)', color: 'var(--foreground-subtle)' }
  return (
    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full capitalize"
      style={s}>
      {role.replace('_', ' ')}
    </span>
  )
}

export default function AdminUsersPage() {
  const [users, setUsers]       = useState<Profile[]>([])
  const [filter, setFilter]     = useState<Filter>('onboarding')
  const [loading, setLoading]   = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [viewingId, setViewingId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      let query = supabase
        .from('profiles')
        .select('*')
        .neq('role', 'admin')
        .order('created_at', { ascending: false })
      if (filter !== 'all') query = query.eq('status', filter)
      const { data } = await query
      setUsers(data ?? [])
      setLoading(false)
    }
    load()
  }, [filter])

  async function updateStatus(userId: string, status: ProfileStatus) {
    setUpdating(userId)
    const { error } = await supabase.from('profiles').update({ status }).eq('id', userId)
    if (!error) setUsers(prev => prev.map(u => u.id === userId ? { ...u, status } : u))
    setUpdating(null)
  }

  // Called from UserProfileModal when a worker is promoted
  function handlePromoted(userId: string) {
    setUsers(prev =>
      prev.map(u => u.id === userId ? { ...u, role: 'account_manager' } : u)
    )
  }

  const tabs: { value: Filter; label: string }[] = [
    { value: 'pending',  label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'all',      label: 'All' },
  ]

  return (
    <PageShell title="Users" description="Review and manage account owners and workers">
      <FilterTabs tabs={tabs} active={filter} onChange={setFilter} />

      <div className="rounded-xl border overflow-hidden"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>

        {/* Section header */}
        <div className="flex items-center gap-2 px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="w-[3px] h-4 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
          <h3 className="text-xs font-medium uppercase tracking-widest"
            style={{ color: 'var(--foreground-subtle)' }}>User list</h3>
          {users.length > 0 && (
            <span className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full"
              style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
              {users.length} {users.length === 1 ? 'user' : 'users'}
            </span>
          )}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : users.length === 0 ? (
          <EmptyState message={`No ${filter === 'all' ? '' : filter} users`} />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
            {/* Column headers */}
            <div className="px-5 py-2.5 grid grid-cols-6 gap-4 text-[11px] font-medium uppercase tracking-widest"
              style={{ color: 'var(--foreground-subtle)', background: 'var(--surface-muted)' }}>
              <span className="col-span-2">User</span>
              <span>Role</span>
              <span>Status</span>
              <span className="col-span-2">Actions</span>
            </div>

            {users.map((user) => (
              <div key={user.id} className="px-5 py-4 grid grid-cols-6 gap-4 items-center">

                {/* Name + meta */}
                <div className="col-span-2 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-medium flex-shrink-0"
                    style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
                    {user.full_name?.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase() ?? '?'}
                  </div>
                  <div>
                    <button
                      onClick={() => setViewingId(user.id)}
                      className="text-sm font-medium text-left hover:underline"
                      style={{ color: 'var(--foreground)' }}
                    >
                      {user.full_name}
                    </button>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
                      {user.country} · {new Date(user.created_at).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric', year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>

                <RolePill role={user.role} />
                <StatusBadge status={user.status} />

                {/* Actions */}
                <div className="col-span-2 flex items-center gap-2 flex-wrap">
                  <ActionBtn
                    onClick={() => setViewingId(user.id)}
                    disabled={false}
                    variant="neutral"
                  >
                    View profile
                  </ActionBtn>

                  {user.status !== 'approved' && (
                    <ActionBtn
                      onClick={() => updateStatus(user.id, 'approved')}
                      disabled={updating === user.id}
                      variant="emerald"
                    >
                      Approve
                    </ActionBtn>
                  )}
                  {user.status !== 'rejected' && (
                    <ActionBtn
                      onClick={() => updateStatus(user.id, 'rejected')}
                      disabled={updating === user.id}
                      variant="red"
                    >
                      Reject
                    </ActionBtn>
                  )}
                  {user.status === 'approved' && (
                    <ActionBtn
                      onClick={() => updateStatus(user.id, 'suspended')}
                      disabled={updating === user.id}
                      variant="neutral"
                    >
                      Suspend
                    </ActionBtn>
                  )}
                  {/* Promote shortcut — also available inside the modal */}
                  {user.role === 'worker' && user.status === 'approved' && (
                    <ActionBtn
                      onClick={() => setViewingId(user.id)}
                      disabled={false}
                      variant="gold"
                    >
                      ⬆ Promote
                    </ActionBtn>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Profile modal */}
      {viewingId && (
        <UserProfileModal
          userId={viewingId}
          onClose={() => setViewingId(null)}
          onPromoted={handlePromoted}
        />
      )}
    </PageShell>
  )
}