'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import Link from 'next/link'

const supabase = createClient()

// ─── Types ────────────────────────────────────────────────────────────────────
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

// ─── Helpers ──────────────────────────────────────────────────────────────────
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

// ─── Sub-components ───────────────────────────────────────────────────────────
function StatCard({
  label,
  value,
  sub,
  accent = 'gold',
}: {
  label: string
  value: string | number
  sub?: string
  accent?: 'gold' | 'emerald' | 'red'
}) {
  const color =
    accent === 'gold' ? 'var(--gold-dark)' :
    accent === 'emerald' ? 'var(--emerald)' : '#991b1b'
  const bar =
    accent === 'gold' ? 'var(--gold)' :
    accent === 'emerald' ? 'var(--emerald)' : '#f87171'

  return (
    <div className="flex gap-3 items-stretch rounded-xl border p-4"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
      <div className="w-[3px] rounded-full flex-shrink-0" style={{ background: bar }} />
      <div>
        <p className="text-[11px] font-medium uppercase tracking-widest mb-1"
          style={{ color: 'var(--foreground-subtle)' }}>{label}</p>
        <p className="text-[22px] font-medium leading-none" style={{ color }}>{value}</p>
        {sub && <p className="text-xs mt-1" style={{ color: 'var(--foreground-subtle)' }}>{sub}</p>}
      </div>
    </div>
  )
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

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AMDashboardPage() {
  const [matches, setMatches] = useState<AssignedMatch[]>([])
  const [loading, setLoading] = useState(true)
  const [amName, setAmName] = useState('')

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single()
      if (profile) setAmName(profile.full_name.split(' ')[0])

      // Fetch all matches assigned to this AM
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
            // Check if today's log is missing (weekdays only)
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

  const totalMatches   = matches.length
  const activeMatches  = matches.filter(m => m.status === 'active').length
  const missingToday   = matches.filter(m => m.missing_today).length
  const totalHours     = matches.reduce((s, m) => s + m.hours_this_week, 0)

  if (loading) return <PageShell title="Dashboard"><LoadingSpinner /></PageShell>

  return (
    <PageShell
      title={`Welcome back, ${amName}`}
      description="Your assigned matches and worker activity this week"
    >
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <StatCard label="Assigned matches" value={totalMatches}          accent="gold" />
        <StatCard label="Active"           value={activeMatches}         accent="emerald" />
        <StatCard label="Hours logged"     value={totalHours.toFixed(1)} sub="This week" accent="gold" />
        <StatCard
          label="Missing logs today"
          value={missingToday}
          sub={missingToday > 0 ? 'Follow up needed' : 'All submitted'}
          accent={missingToday > 0 ? 'red' : 'emerald'}
        />
      </div>

      {/* Matches table */}
      <div className="rounded-xl border overflow-hidden"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>

        {/* Header */}
        <div className="flex items-center gap-2 px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="w-[3px] h-4 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
          <h3 className="text-xs font-medium uppercase tracking-widest"
            style={{ color: 'var(--foreground-subtle)' }}>
            My matches
          </h3>
          {matches.length > 0 && (
            <span className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full"
              style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
              {matches.length} {matches.length === 1 ? 'match' : 'matches'}
            </span>
          )}
        </div>

        {matches.length === 0 ? (
          <EmptyState message="No matches assigned to you yet" />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
            {/* Column headers */}
            <div className="px-5 py-2.5 grid grid-cols-6 gap-4 text-[11px] font-medium uppercase tracking-widest"
              style={{ color: 'var(--foreground-subtle)', background: 'var(--surface-muted)' }}>
              <span className="col-span-2">Pair</span>
              <span>Status</span>
              <span>Logs this week</span>
              <span>Hours</span>
              <span></span>
            </div>

            {matches.map((match) => (
              <div key={match.id} className="px-5 py-4 grid grid-cols-6 gap-4 items-center">
                {/* Pair */}
                <div className="col-span-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs bg-blue-50 text-blue-700 rounded px-2 py-0.5">
                      {match.owner?.full_name ?? 'Owner'}
                    </span>
                    <span className="text-xs" style={{ color: 'var(--foreground-subtle)' }}>↔</span>
                    <span className="text-xs bg-teal-50 text-teal-700 rounded px-2 py-0.5">
                      {match.worker?.full_name ?? 'Worker'}
                    </span>
                  </div>
                  {match.missing_today && (
                    <div className="mt-1.5">
                      <MissingLogBadge />
                    </div>
                  )}
                </div>

                {/* Status */}
                <StatusBadge status={match.status} />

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