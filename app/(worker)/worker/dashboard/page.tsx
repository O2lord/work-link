'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, StatCard, StatusBadge, EmptyState, LoadingSpinner } from '@/components/ui'
import Link from 'next/link'
import type { Contract, DailyLog } from '@/types'

export default function WorkerDashboardPage() {
  const supabase = createClient()

  const [contract, setContract] = useState<Contract | null>(null)
  const [profileStatus, setProfileStatus] = useState<string | null>(null)
  const [todayLog, setTodayLog] = useState<DailyLog | null>(null)
  const [recentLogs, setRecentLogs] = useState<DailyLog[]>([])
  const [loading, setLoading] = useState(true)

  const [tasksDone, setTasksDone] = useState('')
  const [hoursWorked, setHoursWorked] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const [{ data: profileData }, { data: matchData }] = await Promise.all([
        supabase.from('profiles').select('status').eq('id', user.id).single(),
        supabase.from('matches').select('id, contracts(*)').eq('worker_id', user.id).eq('status', 'active').maybeSingle(),
      ])

      if (profileData) setProfileStatus(profileData.status)

      if (!matchData?.contracts) {
        setLoading(false)
        return
      }

      const activeContract = Array.isArray(matchData.contracts)
        ? matchData.contracts[0]
        : matchData.contracts

      setContract(activeContract)

      const { data: todayData } = await supabase
        .from('daily_logs')
        .select('*')
        .eq('contract_id', activeContract.id)
        .eq('log_date', today)
        .single()

      setTodayLog(todayData ?? null)

      const { data: logsData } = await supabase
        .from('daily_logs')
        .select('*')
        .eq('contract_id', activeContract.id)
        .order('log_date', { ascending: false })
        .limit(7)

      setRecentLogs(logsData ?? [])
      setLoading(false)
    }
    load()
  }, [])

  async function handleSubmitLog(e: React.FormEvent) {
    e.preventDefault()
    if (!contract) return

    setSubmitting(true)
    setSubmitError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data, error } = await supabase
      .from('daily_logs')
      .insert({
        contract_id: contract.id,
        worker_id: user.id,
        log_date: today,
        tasks_done: tasksDone,
        hours_worked: hoursWorked ? parseFloat(hoursWorked) : null,
        status: 'submitted',
      })
      .select()
      .single()

    if (error) {
      setSubmitError(error.message)
    } else {
      setTodayLog(data)
      setRecentLogs((prev) => [data, ...prev])
      setTasksDone('')
      setHoursWorked('')
    }
    setSubmitting(false)
  }

  const weekLogs = recentLogs.slice(0, 7)
  const totalHours = weekLogs.reduce((sum, l) => sum + (l.hours_worked ?? 0), 0)
  const estimatedEarnings = contract ? totalHours * contract.hourly_rate * 0.30 : 0

  if (loading) return <PageShell title="Dashboard"><LoadingSpinner /></PageShell>

  return (
    <PageShell
      title="Dashboard"
      description={`Today is ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`}
    >
      {/* ── Onboarding nudge ── */}
      {profileStatus === 'onboarding' && (
        <div className="bg-white border border-[#c9993a]/30 rounded-xl px-5 py-4 mb-6 flex items-center gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-[#0e1117]">
              Complete your profile to get matched
            </p>
            <p className="text-xs text-[#9ca3af] mt-0.5">
              Fill in your details so our team can match you with the right account.
            </p>
          </div>
          <Link href="/worker/profile"
            className="flex-shrink-0 rounded-lg px-4 py-2 text-sm font-medium bg-[#c9993a] text-white">
            Complete profile →
          </Link>
        </div>
      )}

      {!contract ? (
        profileStatus !== 'onboarding' && (
          // ── No contract state ───────────────────────────────────────────
          <div className="bg-[#f5e6c8] border border-[#c9993a]/30 rounded-xl p-6 text-center">
            <p className="text-sm font-medium text-[#8a6320] mb-1">Not yet assigned</p>
            <p className="text-xs text-[#8a6320]/80">
              Our team will assign you to an account once your profile is approved.
            </p>
          </div>
        )
      ) : (
        <>
          {/* ── Stats ─────────────────────────────────────────────────────── */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <StatCard
              label="Hours this week"
              value={totalHours.toFixed(1)}
              sub={`${weekLogs.length} days logged`}
            />
            {/* Gold accent on earnings — the worker's primary motivator */}
            <div className="bg-white rounded-xl border-t-2 border-t-[#c9993a] border border-[rgba(0,0,0,0.10)] px-5 py-4">
              <p className="text-xs text-[#9ca3af] uppercase tracking-widest mb-1">Est. earnings</p>
              <p className="text-2xl font-semibold text-[#c9993a]">${estimatedEarnings.toFixed(2)}</p>
              <p className="text-xs text-[#9ca3af] mt-0.5">30% of gross · paid Wednesday</p>
            </div>
            <StatCard
              label="Rate"
              value={`$${contract.hourly_rate}/hr`}
              sub={`${contract.weekly_hours} hrs/week target`}
            />
          </div>

          {/* ── Today's log ───────────────────────────────────────────────── */}
          <div className="bg-white rounded-xl border border-[rgba(0,0,0,0.10)] p-6 mb-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-medium text-[#9ca3af] uppercase tracking-widest">
                Today&apos;s log
              </h3>
              {todayLog && <StatusBadge status={todayLog.status} />}
            </div>

            {todayLog ? (
              // Already submitted
              <div className="bg-[#f5f4f0] rounded-lg p-4">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-xs text-[#9ca3af]">
                    {todayLog.hours_worked ? `${todayLog.hours_worked}h logged` : 'Hours not specified'}
                  </span>
                  <span className="text-xs text-[rgba(0,0,0,0.15)]">·</span>
                  <span className="text-xs text-[#9ca3af]">
                    Submitted {new Date(todayLog.submitted_at).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-sm text-[#3a3f4a] leading-relaxed">{todayLog.tasks_done}</p>
              </div>
            ) : (
              // Log form
              <form onSubmit={handleSubmitLog} className="space-y-4">
                <div>
                  <label className="block text-xs text-[#9ca3af] uppercase tracking-widest mb-1.5">
                    What did you do today?
                  </label>
                  <textarea
                    required
                    value={tasksDone}
                    onChange={(e) => setTasksDone(e.target.value)}
                    rows={4}
                    className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-3.5 py-2.5 text-sm text-[#0e1117] placeholder-[#9ca3af] bg-[#faf9f6] focus:outline-none focus:border-[rgba(0,0,0,0.30)] transition-colors resize-none"
                    placeholder="Describe the tasks you completed today on the account…"
                  />
                </div>
                <div className="flex items-end gap-4">
                  <div className="w-36">
                    <label className="block text-xs text-[#9ca3af] uppercase tracking-widest mb-1.5">
                      Hours worked
                    </label>
                    <input
                      type="number"
                      min="0.5"
                      max="24"
                      step="0.5"
                      value={hoursWorked}
                      onChange={(e) => setHoursWorked(e.target.value)}
                      className="w-full border border-[rgba(0,0,0,0.12)] rounded-lg px-3.5 py-2.5 text-sm text-[#0e1117] bg-[#faf9f6] focus:outline-none focus:border-[rgba(0,0,0,0.30)] transition-colors"
                      placeholder="8"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-[#0e1117] text-white rounded-lg px-5 py-2.5 text-sm font-medium hover:bg-[#1e2330] disabled:opacity-50 transition-colors"
                  >
                    {submitting ? 'Submitting…' : 'Mark as done'}
                  </button>
                </div>
                {submitError && (
                  <p className="text-xs text-red-500 bg-red-50 rounded-lg px-3 py-2">
                    {submitError}
                  </p>
                )}
              </form>
            )}
          </div>

          {/* ── Recent logs ───────────────────────────────────────────────── */}
          <div className="bg-white rounded-xl border border-[rgba(0,0,0,0.10)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[rgba(0,0,0,0.07)]">
              <h3 className="text-xs font-medium text-[#9ca3af] uppercase tracking-widest">
                Recent logs
              </h3>
            </div>
            {recentLogs.length === 0 ? (
              <EmptyState message="No logs yet. Submit your first log above." />
            ) : (
              <div className="divide-y divide-[rgba(0,0,0,0.06)]">
                {recentLogs.map((log) => (
                  <div key={log.id} className="px-5 py-3.5 flex items-center justify-between">
                    <div>
                      <p className="text-sm text-[#0e1117]">
                        {new Date(log.log_date).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                      <p className="text-xs text-[#9ca3af] mt-0.5 line-clamp-1">{log.tasks_done}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {log.hours_worked && (
                        <span className="text-xs text-[#9ca3af]">{log.hours_worked}h</span>
                      )}
                      <StatusBadge status={log.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </PageShell>
  )
}