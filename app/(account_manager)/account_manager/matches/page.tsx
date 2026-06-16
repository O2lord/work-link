'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import Link from 'next/link'

const supabase = createClient()

interface AssignedMatch {
  id: string
  status: string
  matched_on: string
  owner: { id: string; full_name: string; country: string | null }
  worker: { id: string; full_name: string; country: string | null }
  contract: {
    id: string
    hourly_rate: number
    weekly_hours: number
  } | null
  logs_this_week: number
  hours_this_week: number
  missing_today: boolean
}

function weekStart() {
  const today = new Date()
  const day = today.getDay()
  const diff = day === 0 ? 6 : day - 1
  const start = new Date(today)
  start.setDate(today.getDate() - diff)
  return start.toISOString().split('T')[0]
}

function todayStr() {
  return new Date().toISOString().split('T')[0]
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    active:     { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    paused:     { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    terminated: { bg: '#fee2e2',              color: '#991b1b' },
  }
  const s = map[status] ?? { bg: 'var(--surface-muted)', color: 'var(--foreground-subtle)' }
  return (
    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full inline-block"
      style={{ background: s.bg, color: s.color }}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

function MissingLogBadge() {
  return (
    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full"
      style={{ background: '#fee2e2', color: '#991b1b' }}>
      ⚠ No log today
    </span>
  )
}

export default function AMMatchesPage() {
  const [matches, setMatches] = useState<AssignedMatch[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'active' | 'paused' | 'terminated'>('all')

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: matchRows } = await supabase
        .from('matches')
        .select(`
          id, status, matched_on,
          owner:profiles!matches_owner_id_fkey(id, full_name, country),
          worker:profiles!matches_worker_id_fkey(id, full_name, country),
          contracts(id, hourly_rate, weekly_hours)
        `)
        .eq('account_manager_id', user.id)
        .order('matched_on', { ascending: false })

      if (!matchRows) { setLoading(false); return }

      const ws = weekStart()
      const today = todayStr()

      const enriched = await Promise.all(
        matchRows.map(async (m: any) => {
          const contract = Array.isArray(m.contracts) ? m.contracts[0] : m.contracts

          let logs_this_week = 0
          let hours_this_week = 0
          let missing_today = false

          if (contract) {
            const { data: logs } = await supabase
              .from('daily_logs')
              .select('log_date, hours_worked, status')
              .eq('contract_id', contract.id)
              .gte('log_date', ws)
              .lte('log_date', today)
              .neq('status', 'disputed')

            logs_this_week = logs?.length ?? 0
            hours_this_week = (logs ?? []).reduce(
              (sum: number, l: any) => sum + (l.hours_worked ?? 0), 0
            )
            const dayOfWeek = new Date().getDay()
            if (dayOfWeek >= 1 && dayOfWeek <= 5) {
              missing_today = !(logs ?? []).some((l: any) => l.log_date === today)
            }
          }

          const owner = Array.isArray(m.owner) ? m.owner[0] : m.owner
          const worker = Array.isArray(m.worker) ? m.worker[0] : m.worker

          return {
            id: m.id,
            status: m.status,
            matched_on: m.matched_on,
            owner,
            worker,
            contract: contract ?? null,
            logs_this_week,
            hours_this_week,
            missing_today,
          } as AssignedMatch
        })
      )

      setMatches(enriched)
      setLoading(false)
    }
    load()
  }, [])

  const filtered = filter === 'all' ? matches : matches.filter(m => m.status === filter)

  if (loading) return <PageShell title="My Matches"><LoadingSpinner /></PageShell>

  return (
    <PageShell
      title="My Matches"
      description="All matches assigned to you"
    >
      {/* Filter tabs */}
      {matches.length > 0 && (
        <div className="flex items-center gap-2 mb-6">
          {(['all', 'active', 'paused', 'terminated'] as const).map((f) => {
            const count = f === 'all' ? matches.length : matches.filter(m => m.status === f).length
            const isActive = filter === f
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className="text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
                style={{
                  background: isActive ? 'var(--gold)' : 'var(--surface-muted)',
                  color: isActive ? '#fff' : 'var(--foreground-subtle)',
                  border: `1px solid ${isActive ? 'var(--gold)' : 'var(--border)'}`,
                }}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
                <span className="ml-1.5 opacity-70">{count}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border overflow-hidden"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>

        <div className="flex items-center gap-2 px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="w-[3px] h-4 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
          <h3 className="text-xs font-medium uppercase tracking-widest"
            style={{ color: 'var(--foreground-subtle)' }}>
            {filter === 'all' ? 'All matches' : `${filter.charAt(0).toUpperCase() + filter.slice(1)} matches`}
          </h3>
          {filtered.length > 0 && (
            <span className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full"
              style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
              {filtered.length} {filtered.length === 1 ? 'match' : 'matches'}
            </span>
          )}
        </div>

        {filtered.length === 0 ? (
          <EmptyState message={filter === 'all' ? 'No matches assigned to you yet' : `No ${filter} matches`} />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
            {/* Column headers */}
            <div className="px-5 py-2.5 grid grid-cols-7 gap-4 text-[11px] font-medium uppercase tracking-widest"
              style={{ color: 'var(--foreground-subtle)', background: 'var(--surface-muted)' }}>
              <span className="col-span-2">Pair</span>
              <span>Status</span>
              <span>Rate</span>
              <span>Logs this week</span>
              <span>Hours</span>
              <span></span>
            </div>

            {filtered.map((match) => (
              <div key={match.id} className="px-5 py-4 grid grid-cols-7 gap-4 items-center">
                {/* Pair */}
                <div className="col-span-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs bg-blue-50 text-blue-700 rounded px-2 py-0.5">
                      {match.owner?.full_name ?? 'Owner'}
                    </span>
                    <span className="text-xs" style={{ color: 'var(--foreground-subtle)' }}>↔</span>
                    <span className="text-xs bg-teal-50 text-teal-700 rounded px-2 py-0.5">
                      {match.worker?.full_name ?? 'Worker'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    {match.missing_today && <MissingLogBadge />}
                    <span className="text-[10px]" style={{ color: 'var(--foreground-subtle)' }}>
                      Since {new Date(match.matched_on).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                </div>

                {/* Status */}
                <StatusBadge status={match.status} />

                {/* Rate */}
                <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                  {match.contract ? `$${match.contract.hourly_rate}/hr` : '—'}
                </p>

                {/* Logs count */}
                <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                  {match.logs_this_week} day{match.logs_this_week !== 1 ? 's' : ''}
                </p>

                {/* Hours */}
                <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                  {match.hours_this_week.toFixed(1)}h
                </p>

                {/* View */}
                <Link
                  href={`/account_manager/matches/${match.id}`}
                  className="text-[11px] font-medium px-3 py-1.5 rounded-md transition-colors text-center"
                  style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}
                >
                  View →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  )
}