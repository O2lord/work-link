'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import Link from 'next/link'

const supabase = createClient()

// ─── Types ────────────────────────────────────────────────────────────────────
interface MatchDetail {
  id: string
  status: string
  matched_on: string
  owner: { id: string; full_name: string; country: string | null; phone: string | null }
  worker: { id: string; full_name: string; country: string | null; phone: string | null }
  contract: {
    id: string
    hourly_rate: number
    weekly_hours: number
    start_date: string
    status: string
  } | null
}

interface DailyLog {
  id: string
  log_date: string
  tasks_done: string
  hours_worked: number | null
  status: string
  submitted_at: string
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

// ─── Sub-components ───────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    active:     { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    paused:     { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    terminated: { bg: '#fee2e2',              color: '#991b1b' },
    submitted:  { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    reviewed:   { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    disputed:   { bg: '#fee2e2',              color: '#991b1b' },
  }
  const s = map[status] ?? { bg: 'var(--surface-muted)', color: 'var(--foreground-subtle)' }
  return (
    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full inline-block"
      style={{ background: s.bg, color: s.color }}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

function InfoCard({
  title,
  rows,
}: {
  title: string
  rows: { label: string; value: string | null | undefined }[]
}) {
  return (
    <div className="rounded-xl border overflow-hidden"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
      <div className="flex items-center gap-2 px-5 py-4 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="w-[3px] h-4 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
        <h3 className="text-xs font-medium uppercase tracking-widest"
          style={{ color: 'var(--foreground-subtle)' }}>{title}</h3>
      </div>
      <div className="px-5 py-4 space-y-3">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between">
            <span className="text-xs" style={{ color: 'var(--foreground-subtle)' }}>{label}</span>
            <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
              {value ?? '—'}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AMMatchDetailPage() {
  const params = useParams()
  const router = useRouter()
  const matchId = params.id as string

  const [match, setMatch] = useState<MatchDetail | null>(null)
  const [logs, setLogs] = useState<DailyLog[]>([])
  const [allLogs, setAllLogs] = useState<DailyLog[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingLog, setUpdatingLog] = useState<string | null>(null)
  const [showAllLogs, setShowAllLogs] = useState(false)

  useEffect(() => {
    if (!matchId) return
    async function load() {
      // Verify AM is assigned to this match
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: matchRow, error } = await supabase
        .from('matches')
        .select(`
          id, status, matched_on,
          owner:profiles!matches_owner_id_fkey(id, full_name, country, phone),
          worker:profiles!matches_worker_id_fkey(id, full_name, country, phone),
          contracts(id, hourly_rate, weekly_hours, start_date, status)
        `)
        .eq('id', matchId)
        .eq('account_manager_id', user.id)
        .single()

      if (error || !matchRow) {
        router.replace('/account_manager/dashboard')
        return
      }

      const owner  = Array.isArray(matchRow.owner)  ? matchRow.owner[0]  : matchRow.owner
      const worker = Array.isArray(matchRow.worker) ? matchRow.worker[0] : matchRow.worker
      const contract = Array.isArray((matchRow as any).contracts)
        ? (matchRow as any).contracts[0]
        : (matchRow as any).contracts

      setMatch({
        id: matchRow.id,
        status: matchRow.status,
        matched_on: matchRow.matched_on,
        owner,
        worker,
        contract: contract ?? null,
      })

      if (contract) {
        const ws = weekStart()
        const today = new Date().toISOString().split('T')[0]

        const [{ data: weekLogs }, { data: historyLogs }] = await Promise.all([
          supabase
            .from('daily_logs')
            .select('*')
            .eq('contract_id', contract.id)
            .gte('log_date', ws)
            .lte('log_date', today)
            .order('log_date', { ascending: false }),
          supabase
            .from('daily_logs')
            .select('*')
            .eq('contract_id', contract.id)
            .order('log_date', { ascending: false })
            .limit(30),
        ])

        setLogs(weekLogs ?? [])
        setAllLogs(historyLogs ?? [])
      }

      setLoading(false)
    }
    load()
  }, [matchId, router])

  async function updateLogStatus(logId: string, status: 'reviewed' | 'disputed') {
    setUpdatingLog(logId)
    const { error } = await supabase.from('daily_logs').update({ status }).eq('id', logId)
    if (!error) {
      const update = (l: DailyLog) => l.id === logId ? { ...l, status } : l
      setLogs(prev => prev.map(update))
      setAllLogs(prev => prev.map(update))
    }
    setUpdatingLog(null)
  }

  const displayedLogs = showAllLogs ? allLogs : logs

  if (loading) return <PageShell title="Match detail"><LoadingSpinner /></PageShell>
  if (!match)  return <PageShell title="Match detail"><EmptyState message="Match not found" /></PageShell>

  const hoursThisWeek = logs.reduce((s, l) => s + (l.hours_worked ?? 0), 0)
  const grossThisWeek = match.contract
    ? hoursThisWeek * match.contract.hourly_rate
    : 0

  return (
    <PageShell
      title="Match detail"
      description={`${match.owner?.full_name} ↔ ${match.worker?.full_name}`}
      action={
        <Link href="/account_manager/dashboard"
          className="text-sm px-4 py-2 rounded-lg border transition-colors"
          style={{ borderColor: 'var(--border)', color: 'var(--foreground-muted)' }}>
          ← Back
        </Link>
      }
    >
      {/* Top info grid */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <InfoCard
          title="Account owner"
          rows={[
            { label: 'Name',    value: match.owner?.full_name },
            { label: 'Country', value: match.owner?.country },
            { label: 'Phone',   value: match.owner?.phone },
          ]}
        />
        <InfoCard
          title="Worker"
          rows={[
            { label: 'Name',    value: match.worker?.full_name },
            { label: 'Country', value: match.worker?.country },
            { label: 'Phone',   value: match.worker?.phone },
          ]}
        />
        <InfoCard
          title="Contract"
          rows={[
            { label: 'Rate',         value: match.contract ? `$${match.contract.hourly_rate}/hr` : null },
            { label: 'Weekly hours', value: match.contract ? `${match.contract.weekly_hours}h` : null },
            { label: 'Start date',   value: match.contract?.start_date },
            { label: 'Status',       value: match.contract?.status },
          ]}
        />
      </div>

      {/* This week summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Days logged this week', value: logs.length },
          { label: 'Hours this week',       value: `${hoursThisWeek.toFixed(1)}h` },
          { label: 'Gross this week',       value: `$${grossThisWeek.toFixed(2)}` },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border p-4 flex gap-3 items-stretch"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
            <div className="w-[3px] rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
            <div>
              <p className="text-[11px] font-medium uppercase tracking-widest mb-1"
                style={{ color: 'var(--foreground-subtle)' }}>{label}</p>
              <p className="text-[22px] font-medium leading-none"
                style={{ color: 'var(--gold-dark)' }}>{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Logs panel */}
      <div className="rounded-xl border overflow-hidden"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2 px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="w-[3px] h-4 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
          <h3 className="text-xs font-medium uppercase tracking-widest"
            style={{ color: 'var(--foreground-subtle)' }}>
            {showAllLogs ? 'All logs (last 30)' : 'This week\'s logs'}
          </h3>
          <button
            onClick={() => setShowAllLogs(v => !v)}
            className="ml-auto text-[11px] font-medium transition-colors"
            style={{ color: 'var(--gold-dark)' }}
          >
            {showAllLogs ? 'Show this week →' : 'View all logs →'}
          </button>
        </div>

        {displayedLogs.length === 0 ? (
          <EmptyState message={showAllLogs ? 'No logs yet' : 'No logs submitted this week'} />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
            {/* Column headers */}
            <div className="px-5 py-2.5 grid grid-cols-6 gap-4 text-[11px] font-medium uppercase tracking-widest"
              style={{ color: 'var(--foreground-subtle)', background: 'var(--surface-muted)' }}>
              <span>Date</span>
              <span>Hours</span>
              <span className="col-span-3">Tasks done</span>
              <span>Actions</span>
            </div>

            {displayedLogs.map((log) => (
              <div key={log.id} className="px-5 py-4 grid grid-cols-6 gap-4 items-start">
                <div>
                  <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                    {new Date(log.log_date).toLocaleDateString('en-US', {
                      weekday: 'short', month: 'short', day: 'numeric',
                    })}
                  </p>
                  <div className="mt-1.5">
                    <StatusBadge status={log.status} />
                  </div>
                </div>

                <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                  {log.hours_worked ? `${log.hours_worked}h` : '—'}
                </p>

                <p className="text-sm leading-relaxed col-span-3 line-clamp-3"
                  style={{ color: 'var(--foreground-muted)' }}>
                  {log.tasks_done}
                </p>

                <div className="flex flex-col gap-1.5">
                  {log.status !== 'reviewed' && (
                    <button
                      onClick={() => updateLogStatus(log.id, 'reviewed')}
                      disabled={updatingLog === log.id}
                      className="text-[11px] font-medium rounded-md px-2.5 py-1 disabled:opacity-40 transition-opacity"
                      style={{ background: 'var(--emerald-light)', color: 'var(--emerald)', border: '0.5px solid var(--emerald)' }}
                    >
                      Mark reviewed
                    </button>
                  )}
                  {log.status !== 'disputed' && (
                    <button
                      onClick={() => updateLogStatus(log.id, 'disputed')}
                      disabled={updatingLog === log.id}
                      className="text-[11px] font-medium rounded-md px-2.5 py-1 disabled:opacity-40 transition-opacity"
                      style={{ background: '#fee2e2', color: '#991b1b', border: '0.5px solid #fca5a5' }}
                    >
                      Flag dispute
                    </button>
                  )}
                  {log.status === 'disputed' && (
                    <button
                      onClick={() => updateLogStatus(log.id, 'reviewed')}
                      disabled={updatingLog === log.id}
                      className="text-[11px] font-medium rounded-md px-2.5 py-1 disabled:opacity-40 transition-opacity"
                      style={{ background: 'var(--surface-muted)', color: 'var(--foreground-muted)', border: '0.5px solid var(--border)' }}
                    >
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick link to payments */}
      <div className="mt-4 flex justify-end">
        <Link
          href="/account_manager/payments"
          className="text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
          style={{ background: 'var(--gold)', color: '#fff' }}
        >
          Go to payments →
        </Link>
      </div>
    </PageShell>
  )
}