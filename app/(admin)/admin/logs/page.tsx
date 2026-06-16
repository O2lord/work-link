'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import FilterTabs from '@/components/ui/flitertabs'
import TableHeader from '@/components/ui/tableheader'
import type { DailyLog, LogStatus } from '@/types'

type Filter = 'all' | 'submitted' | 'reviewed' | 'disputed'

interface EnrichedLog extends DailyLog {
  worker_name?: string
  owner_name?: string
}

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    submitted: { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    reviewed:  { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    disputed:  { bg: '#fee2e2',              color: '#991b1b' },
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

// ── Action button ─────────────────────────────────────────────────────────────
function ActionBtn({
  onClick,
  disabled,
  variant,
  children,
}: {
  onClick: () => void
  disabled: boolean
  variant: 'emerald' | 'red' | 'neutral'
  children: React.ReactNode
}) {
  const styles = {
    emerald: { background: 'var(--emerald-light)', color: 'var(--emerald)',        border: '0.5px solid var(--emerald)' },
    red:     { background: '#fee2e2',              color: '#991b1b',               border: '0.5px solid #fca5a5' },
    neutral: { background: 'var(--surface-muted)', color: 'var(--foreground-muted)', border: '0.5px solid var(--border)' },
  }
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="text-[11px] font-medium rounded-md px-2.5 py-1 transition-opacity disabled:opacity-40"
      style={styles[variant]}
    >
      {children}
    </button>
  )
}

export default function AdminLogsPage() {
  const supabase = createClient()
  const [logs, setLogs] = useState<EnrichedLog[]>([])
  const [filter, setFilter] = useState<Filter>('submitted')
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      let query = supabase
        .from('daily_logs')
        .select(`
          *,
          worker:profiles!daily_logs_worker_id_fkey(full_name),
          contract:contracts(
            match_id,
            matches(
              owner:profiles!matches_owner_id_fkey(full_name)
            )
          )
        `)
        .order('submitted_at', { ascending: false })
        .limit(100)

      if (filter !== 'all') query = query.eq('status', filter)

      const { data } = await query
      setLogs(
        (data ?? []).map((log: any) => ({
          ...log,
          worker_name: log.worker?.full_name ?? 'Unknown',
          owner_name: log.contract?.matches?.owner?.full_name ?? 'Unknown',
        }))
      )
      setLoading(false)
    }
    load()
  }, [filter])

  async function updateLogStatus(logId: string, status: LogStatus) {
    setUpdating(logId)
    const { error } = await supabase.from('daily_logs').update({ status }).eq('id', logId)
    if (!error) setLogs((prev) => prev.map((l) => (l.id === logId ? { ...l, status } : l)))
    setUpdating(null)
  }

  const tabs: { value: Filter; label: string }[] = [
    { value: 'submitted', label: 'Submitted' },
    { value: 'reviewed',  label: 'Reviewed' },
    { value: 'disputed',  label: 'Disputed' },
    { value: 'all',       label: 'All' },
  ]

  const columns = [
    { label: 'Date' },
    { label: 'Worker' },
    { label: 'Owner' },
    { label: 'Tasks done', span: 2 },
    { label: 'Actions' },
  ]

  return (
    <PageShell title="Logs" description="All daily work logs across active contracts">
      <FilterTabs tabs={tabs} active={filter} onChange={setFilter} />

      <div
        className="rounded-xl border overflow-hidden"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {/* Section header */}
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
            Log entries
          </h3>
          {logs.length > 0 && (
            <span
              className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full"
              style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}
            >
              {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
            </span>
          )}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : logs.length === 0 ? (
          <EmptyState message={`No ${filter === 'all' ? '' : filter} logs`} />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
            {/* Column headers */}
            <div
              className="px-5 py-2.5 grid grid-cols-6 gap-4 text-[11px] font-medium uppercase tracking-widest"
              style={{ color: 'var(--foreground-subtle)', background: 'var(--surface-muted)' }}
            >
              <span>Date</span>
              <span>Worker</span>
              <span>Owner</span>
              <span className="col-span-2">Tasks done</span>
              <span>Actions</span>
            </div>

            {logs.map((log) => (
              <div
                key={log.id}
                className="px-5 py-4 grid grid-cols-6 gap-4 items-start"
              >
                {/* Date + hours + badge */}
                <div>
                  <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                    {new Date(log.log_date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                  {log.hours_worked && (
                    <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
                      {log.hours_worked}h
                    </p>
                  )}
                  <div className="mt-1.5">
                    <StatusBadge status={log.status} />
                  </div>
                </div>

                {/* Worker */}
                <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                  {log.worker_name}
                </p>

                {/* Owner */}
                <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                  {log.owner_name}
                </p>

                {/* Tasks */}
                <p
                  className="text-sm leading-relaxed col-span-2 line-clamp-3"
                  style={{ color: 'var(--foreground-muted)' }}
                >
                  {log.tasks_done}
                </p>

                {/* Actions */}
                <div className="flex flex-col gap-1.5">
                  {log.status !== 'reviewed' && (
                    <ActionBtn
                      onClick={() => updateLogStatus(log.id, 'reviewed')}
                      disabled={updating === log.id}
                      variant="emerald"
                    >
                      Mark reviewed
                    </ActionBtn>
                  )}
                  {log.status !== 'disputed' && (
                    <ActionBtn
                      onClick={() => updateLogStatus(log.id, 'disputed')}
                      disabled={updating === log.id}
                      variant="red"
                    >
                      Flag dispute
                    </ActionBtn>
                  )}
                  {log.status === 'disputed' && (
                    <ActionBtn
                      onClick={() => updateLogStatus(log.id, 'reviewed')}
                      disabled={updating === log.id}
                      variant="neutral"
                    >
                      Resolve
                    </ActionBtn>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  )
}