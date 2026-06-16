'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, StatCard, EmptyState, LoadingSpinner } from '@/components/ui'
import type { DailyLog } from '@/types'

type GroupedLogs = Record<string, DailyLog[]>

const statusColors: Record<string, string> = {
  reviewed:     'bg-[#d4ede3] text-[#1a6b4a]',
  approved:     'bg-[#d4ede3] text-[#1a6b4a]',
  completed:    'bg-[#d4ede3] text-[#1a6b4a]',
  pending:      'bg-[#f5e6c8] text-[#8a6320]',
  processing:   'bg-[#f5e6c8] text-[#8a6320]',
  submitted:    'bg-[#f5e6c8] text-[#8a6320]',
  disputed:     'bg-red-100 text-red-700',
  rejected:     'bg-red-100 text-red-700',
}

function LogStatusBadge({ status }: { status: string }) {
  const cls = statusColors[status] ?? 'bg-[#f5f4f0] text-[#6b7280]'
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize ${cls}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

export default function WorkerLogsPage() {
  const supabase = createClient()
  const [logs, setLogs] = useState<DailyLog[]>([])
  const [loading, setLoading] = useState(true)
  const [contractId, setContractId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: matchData } = await supabase
        .from('matches')
        .select('id, contracts(id)')
        .eq('worker_id', user.id)
        .eq('status', 'active')
        .single()

      const cid = Array.isArray(matchData?.contracts)
        ? matchData.contracts[0]?.id
        : (matchData?.contracts as { id: string } | null | undefined)?.id

      if (!cid) { setLoading(false); return }

      setContractId(cid)

      const { data } = await supabase
        .from('daily_logs')
        .select('*')
        .eq('contract_id', cid)
        .order('log_date', { ascending: false })

      setLogs(data ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const totalHours = logs.reduce((sum, l) => sum + (l.hours_worked ?? 0), 0)
  const totalDays = logs.length
  const disputedCount = logs.filter((l) => l.status === 'disputed').length

  // Group by week
  const grouped: GroupedLogs = logs.reduce((acc, log) => {
    const date = new Date(log.log_date)
    const weekStart = new Date(date)
    weekStart.setDate(date.getDate() - date.getDay() + 1)
    const key = weekStart.toISOString().split('T')[0]
    if (!acc[key]) acc[key] = []
    acc[key].push(log)
    return acc
  }, {} as GroupedLogs)

  if (loading) return <PageShell title="My Logs"><LoadingSpinner /></PageShell>

  return (
    <PageShell title="My Logs" description="Full history of your daily submissions">

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="Total days worked" value={totalDays} />
        {/* Hours gets gold accent — it's the core value metric */}
        <div className="bg-white rounded-xl border-t-2 border-t-[#c9993a] border border-[rgba(0,0,0,0.10)] px-5 py-4">
          <p className="text-[11px] uppercase tracking-widest text-[#9ca3af] mb-1">Total hours logged</p>
          <p className="text-2xl font-medium text-[#c9993a]">{totalHours.toFixed(1)}h</p>
        </div>
        <StatCard
          label="Disputed logs"
          value={disputedCount}
          sub={disputedCount > 0 ? 'Contact admin' : 'All clear'}
        />
      </div>

      {!contractId || logs.length === 0 ? (
        <div className="bg-white rounded-xl border border-[rgba(0,0,0,0.10)]">
          <EmptyState message="No logs yet. Start logging on your dashboard." />
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([weekStart, weekLogs]) => {
            const weekDate = new Date(weekStart)
            const weekEnd = new Date(weekStart)
            weekEnd.setDate(weekEnd.getDate() + 6)
            const weekHours = weekLogs.reduce((sum, l) => sum + (l.hours_worked ?? 0), 0)

            return (
              <div
                key={weekStart}
                className="bg-white rounded-xl border border-[rgba(0,0,0,0.10)] overflow-hidden"
              >
                {/* Week header */}
                <div className="px-5 py-3 bg-[#f5f4f0] border-b border-[rgba(0,0,0,0.08)] flex items-center justify-between">
                  <p className="text-sm font-medium text-[#3a3f4a]">
                    Week of{' '}
                    {weekDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    {' – '}
                    {weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#9ca3af]">{weekLogs.length} days</span>
                    <span className="text-xs text-[#9ca3af]">{weekHours.toFixed(1)}h total</span>
                  </div>
                </div>

                {/* Log entries */}
                <div className="divide-y divide-[rgba(0,0,0,0.06)]">
                  {weekLogs.map((log) => (
                    <div key={log.id} className="px-5 py-4 flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5">
                          <p className="text-sm font-medium text-[#0e1117]">
                            {new Date(log.log_date).toLocaleDateString('en-US', {
                              weekday: 'long', month: 'short', day: 'numeric',
                            })}
                          </p>
                          {log.hours_worked && (
                            <span className="text-[11px] text-[#9ca3af]">{log.hours_worked}h</span>
                          )}
                        </div>
                        <p className="text-sm text-[#6b7280] leading-relaxed">{log.tasks_done}</p>
                        <p className="text-[11px] text-[#9ca3af] mt-1.5">
                          Submitted{' '}
                          {new Date(log.submitted_at).toLocaleString('en-US', {
                            month: 'short', day: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <LogStatusBadge status={log.status} />
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </PageShell>
  )
}