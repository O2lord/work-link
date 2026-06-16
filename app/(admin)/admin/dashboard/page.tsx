'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import Link from 'next/link'
import type { Profile, Match, DailyLog } from '@/types'

// ── Stat card (Concept A — gold/emerald accent bar) ───────────────────────────
function StatCard({
  label,
  value,
  sub,
  accent = 'gold',
}: {
  label: string
  value: string | number
  sub?: string
  accent?: 'gold' | 'emerald'
}) {
  return (
    <div
      className="flex gap-3 items-stretch rounded-xl border p-4"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      <div
        className="w-[3px] rounded-full flex-shrink-0"
        style={{ background: accent === 'gold' ? 'var(--gold)' : 'var(--emerald)' }}
      />
      <div>
        <p
          className="text-[11px] font-medium uppercase tracking-widest mb-1"
          style={{ color: 'var(--foreground-subtle)' }}
        >
          {label}
        </p>
        <p
          className="text-[22px] font-medium leading-none"
          style={{ color: accent === 'gold' ? 'var(--gold-dark)' : 'var(--foreground)' }}
        >
          {value}
        </p>
        {sub && (
          <p className="text-xs mt-1" style={{ color: 'var(--foreground-subtle)' }}>
            {sub}
          </p>
        )}
      </div>
    </div>
  )
}

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    pending:    { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    approved:   { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    submitted:  { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    reviewed:   { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    active:     { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    disputed:   { bg: '#fee2e2',              color: '#991b1b' },
    rejected:   { bg: '#fee2e2',              color: '#991b1b' },
    terminated: { bg: '#fee2e2',              color: '#991b1b' },
    suspended:  { bg: 'var(--surface-slate)', color: 'var(--foreground-muted)' },
    paused:     { bg: 'var(--surface-slate)', color: 'var(--foreground-muted)' },
    completed:  { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    processing: { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
  }
  const s = map[status] ?? { bg: 'var(--surface-muted)', color: 'var(--foreground-subtle)' }
  return (
    <span
      className="text-[11px] font-medium px-2.5 py-0.5 rounded-full inline-block"
      style={{ background: s.bg, color: s.color }}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

// ── Section panel ─────────────────────────────────────────────────────────────
function Panel({
  title,
  href,
  children,
  className = '',
}: {
  title: string
  href: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={`rounded-xl border overflow-hidden ${className}`}
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      <div
        className="flex items-center gap-2 px-5 py-4 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div
          className="w-[3px] h-4 rounded-full flex-shrink-0"
          style={{ background: 'var(--gold)' }}
        />
        <h3
          className="text-xs font-medium uppercase tracking-widest"
          style={{ color: 'var(--foreground-subtle)' }}
        >
          {title}
        </h3>
        <Link
          href={href}
          className="ml-auto text-[11px] font-medium transition-colors"
          style={{ color: 'var(--gold-dark)' }}
        >
          View all →
        </Link>
      </div>
      {children}
    </div>
  )
}

export default function AdminDashboardPage() {
  const supabase = createClient()

  const [pendingUsers, setPendingUsers] = useState<Profile[]>([])
  const [activeMatches, setActiveMatches] = useState<Match[]>([])
  const [recentLogs, setRecentLogs] = useState<DailyLog[]>([])
  const [stats, setStats] = useState({
    totalOwners: 0,
    totalWorkers: 0,
    totalAccountManagers: 0,
    activeContracts: 0,
    pendingPayments: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [
        { data: pending },
        { data: matches },
        { data: logs },
        { count: ownerCount },
        { count: workerCount },
        { count: managerCount },
        { count: contractCount },
        { count: paymentCount },
      ] = await Promise.all([
        supabase.from('profiles').select('*').eq('status', 'pending').order('created_at', { ascending: false }).limit(5),
        supabase.from('matches').select('*, owner:profiles!matches_owner_id_fkey(full_name, country), worker:profiles!matches_worker_id_fkey(full_name, country)').eq('status', 'active').order('matched_on', { ascending: false }).limit(5),
        supabase.from('daily_logs').select('*').order('submitted_at', { ascending: false }).limit(5),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'owner'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'worker'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'account_manager'),
        supabase.from('contracts').select('*', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('payments').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      ])

      setPendingUsers(pending ?? [])
      setActiveMatches((matches as unknown as Match[]) ?? [])
      setRecentLogs(logs ?? [])
      setStats({
        totalOwners: ownerCount ?? 0,
        totalWorkers: workerCount ?? 0,
        totalAccountManagers: managerCount ?? 0,
        activeContracts: contractCount ?? 0,
        pendingPayments: paymentCount ?? 0,
      })
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <PageShell title="Admin Dashboard"><LoadingSpinner /></PageShell>

  return (
    <PageShell title="Admin Dashboard" description="Platform overview">

      {/* ── Stats ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-5 gap-4 mb-8">
        <StatCard label="Account owners"   value={stats.totalOwners}    accent="gold" />
        <StatCard label="Workers"          value={stats.totalWorkers}   accent="gold" />
        <StatCard label="Account managers" value={stats.totalAccountManagers} accent="gold" />
        <StatCard label="Active contracts" value={stats.activeContracts} accent="emerald" />
        <StatCard
          label="Pending payments"
          value={stats.pendingPayments}
          sub={stats.pendingPayments > 0 ? 'Due Wednesday' : 'All clear'}
          accent={stats.pendingPayments > 0 ? 'gold' : 'emerald'}
        />
      </div>

      <div className="grid grid-cols-2 gap-6">

        {/* ── Pending reviews ───────────────────────────────────────── */}
        <Panel title="Pending reviews" href="/admin/users">
          {pendingUsers.length === 0 ? (
            <EmptyState message="No pending reviews" />
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
              {pendingUsers.map((user) => (
                <div key={user.id} className="px-5 py-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                      {user.full_name}
                    </p>
                    <p
                      className="text-xs capitalize mt-0.5"
                      style={{ color: 'var(--foreground-subtle)' }}
                    >
                      {user.role} · {user.country}
                    </p>
                  </div>
                  <StatusBadge status={user.status} />
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* ── Active matches ────────────────────────────────────────── */}
        <Panel title="Active matches" href="/admin/matches">
          {activeMatches.length === 0 ? (
            <EmptyState message="No active matches yet" />
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
              {activeMatches.map((match) => (
                <div key={match.id} className="px-5 py-3.5">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium" style={{ color: 'var(--foreground)' }}>
                      {(match.owner as unknown as Profile)?.full_name ?? 'Owner'}
                    </span>
                    <span
                      className="text-xs px-1.5 py-0.5 rounded-full font-medium"
                      style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}
                    >
                      ↔
                    </span>
                    <span className="font-medium" style={{ color: 'var(--foreground)' }}>
                      {(match.worker as unknown as Profile)?.full_name ?? 'Worker'}
                    </span>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
                    Matched{' '}
                    {new Date(match.matched_on).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* ── Recent log submissions ────────────────────────────────── */}
        <Panel title="Recent log submissions" href="/admin/logs" className="col-span-2">
          {recentLogs.length === 0 ? (
            <EmptyState message="No logs submitted yet" />
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
              {recentLogs.map((log) => (
                <div key={log.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Timeline dot */}
                    <div
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{
                        background:
                          log.status === 'disputed'
                            ? '#ef4444'
                            : log.status === 'reviewed'
                            ? 'var(--emerald)'
                            : 'var(--gold)',
                      }}
                    />
                    <div className="min-w-0">
                      <p
                        className="text-sm line-clamp-1"
                        style={{ color: 'var(--foreground-muted)' }}
                      >
                        {log.tasks_done}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
                        {new Date(log.log_date).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        })}
                        {log.hours_worked ? ` · ${log.hours_worked}h` : ''}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={log.status} />
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </PageShell>
  )
}