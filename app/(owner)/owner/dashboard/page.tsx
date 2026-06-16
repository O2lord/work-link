'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import Link from 'next/link'
import type { DailyLog, Contract, Payment } from '@/types'

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({
  label, value, sub, accent = 'gold',
}: {
  label: string; value: string; sub: string; accent?: 'gold' | 'emerald'
}) {
  return (
    <div className="flex gap-3 items-stretch bg-surface rounded-xl border border-border p-4">
      <div className="w-[3px] rounded-full flex-shrink-0"
        style={{ background: accent === 'gold' ? 'var(--gold)' : 'var(--emerald)' }} />
      <div>
        <p className="text-[11px] font-medium uppercase tracking-widest text-foreground-subtle mb-1">
          {label}
        </p>
        <p className="text-[22px] font-medium leading-none"
          style={{ color: accent === 'gold' ? 'var(--gold-dark)' : 'var(--foreground)' }}>
          {value}
        </p>
        <p className="text-xs text-foreground-subtle mt-1">{sub}</p>
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const isReview = status === 'review' || status === 'pending' || status === 'submitted'
  return (
    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full"
      style={isReview
        ? { background: 'var(--gold-light)', color: 'var(--gold-dark)' }
        : { background: 'var(--emerald-light)', color: 'var(--emerald)' }
      }>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

function TimelineDot({ status }: { status: string }) {
  const isReview = status === 'review' || status === 'pending'
  return (
    <div className="w-2 h-2 rounded-full flex-shrink-0 mt-[5px]"
      style={{ background: isReview ? 'var(--gold)' : 'var(--emerald)' }} />
  )
}

export default function OwnerDashboardPage() {
  const supabase = createClient()

  const [contract, setContract] = useState<Contract | null>(null)
  const [logs, setLogs] = useState<DailyLog[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [profileStatus, setProfileStatus] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const [{ data: profileData }, { data: matchData }] = await Promise.all([
        supabase.from('profiles').select('status').eq('id', user.id).single(),
        supabase.from('matches').select('id, contracts(*)').eq('owner_id', user.id).eq('status', 'active').maybeSingle(),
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

      const weekStart = new Date()
      const dayOfWeek = weekStart.getDay()
      weekStart.setDate(weekStart.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1))
      const weekStartStr = weekStart.toISOString().split('T')[0]

      const [{ data: logsData }, { data: paymentsData }] = await Promise.all([
        supabase.from('daily_logs').select('*').eq('contract_id', activeContract.id).gte('log_date', weekStartStr).order('log_date', { ascending: false }),
        supabase.from('payments').select('*').eq('contract_id', activeContract.id).order('payment_date', { ascending: false }).limit(5),
      ])

      setLogs(logsData ?? [])
      setPayments(paymentsData ?? [])
      setLoading(false)
    }
    load()
  }, [])

  // Realtime subscription
  useEffect(() => {
    if (!contract) return
    const channel = supabase
      .channel('owner-logs')
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'daily_logs',
        filter: `contract_id=eq.${contract.id}`,
      }, (payload) => {
        setLogs(prev => [payload.new as DailyLog, ...prev])
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [contract])

  const totalHoursThisWeek = logs.reduce((sum, l) => sum + (l.hours_worked ?? 0), 0)
  const estimatedEarnings = contract ? totalHoursThisWeek * contract.hourly_rate * 0.4 : 0
  const lastPayment = payments[0]

  if (loading) return <PageShell title="Dashboard"><LoadingSpinner /></PageShell>

  return (
    <PageShell title="Dashboard" description="Your account activity this week">

      {/* ── Onboarding nudge ── */}
      {profileStatus === 'onboarding' && (
        <div className="rounded-xl border px-5 py-4 mb-6 flex items-center gap-4"
          style={{ background: 'var(--surface)', borderColor: 'var(--gold)' }}>
          <div className="flex-1">
            <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
              Tell us about your account to get matched
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
              Fill in your account details so our team can find the right worker for you.
            </p>
          </div>
          <Link href="/owner/onboarding"
            className="flex-shrink-0 rounded-lg px-4 py-2 text-sm font-medium"
            style={{ background: 'var(--gold)', color: '#fff' }}>
            Set up account →
          </Link>
        </div>
      )}

      {/* ── Pending nudge ── */}
      {profileStatus === 'pending' && (
        <div className="rounded-xl border px-5 py-4 mb-6 flex items-center gap-4"
          style={{ background: 'var(--gold-light)', borderColor: 'var(--gold)' }}>
          <div className="w-2 h-2 rounded-full flex-shrink-0 animate-pulse"
            style={{ background: 'var(--gold)' }} />
          <div>
            <p className="text-sm font-medium" style={{ color: 'var(--gold-dark)' }}>
              Account under review
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--gold-dark)', opacity: 0.8 }}>
              Our team is reviewing your account details. You&apos;ll be notified once approved.
            </p>
          </div>
        </div>
      )}

      {!contract ? (
        /* ── Awaiting match (approved but no contract yet) ── */
        profileStatus === 'approved' && (
          <div className="rounded-xl p-6 text-center border"
            style={{ background: 'var(--gold-light)', borderColor: 'var(--gold)' }}>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--gold-dark)' }}>
              Awaiting match
            </p>
            <p className="text-xs" style={{ color: 'var(--gold-dark)', opacity: 0.8 }}>
              Our team is finding the right worker for your account. You&apos;ll be notified once matched.
            </p>
          </div>
        )
      ) : (
        <>
          {/* ── Stat cards ── */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <StatCard
              label="Hours this week"
              value={totalHoursThisWeek.toFixed(1)}
              sub={`${logs.length} day${logs.length !== 1 ? 's' : ''} logged`}
              accent="gold"
            />
            <StatCard
              label="Est. earnings"
              value={`$${estimatedEarnings.toFixed(2)}`}
              sub="40% of gross · paid Wednesday"
              accent="gold"
            />
            <StatCard
              label="Last payment"
              value={lastPayment ? `$${lastPayment.owner_share.toFixed(2)}` : '—'}
              sub={lastPayment ? lastPayment.payment_date : 'No payments yet'}
              accent="emerald"
            />
          </div>

          {/* ── Active contract ── */}
          <div className="bg-surface rounded-xl border border-border p-5 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-[3px] h-4 rounded-full" style={{ background: 'var(--gold)' }} />
              <h3 className="text-xs font-medium uppercase tracking-widest text-foreground-subtle">
                Active contract
              </h3>
              <span className="ml-auto text-[11px] font-medium px-2.5 py-0.5 rounded-full"
                style={{ background: 'var(--emerald-light)', color: 'var(--emerald)' }}>
                Active
              </span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-foreground-subtle mb-1">Hourly rate</p>
                <p className="font-medium text-foreground">${contract.hourly_rate}/hr</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-widest text-foreground-subtle mb-1">Weekly hours</p>
                <p className="font-medium text-foreground">{contract.weekly_hours} hrs</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-widest text-foreground-subtle mb-1">Payout day</p>
                <p className="font-medium text-foreground capitalize">{contract.payment_day}</p>
              </div>
            </div>
          </div>

          {/* ── Daily logs ── */}
          <div className="bg-surface rounded-xl border border-border overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-border-subtle">
              <div className="w-[3px] h-4 rounded-full" style={{ background: 'var(--gold)' }} />
              <h3 className="text-xs font-medium uppercase tracking-widest text-foreground-subtle">
                This week&apos;s logs
              </h3>
              {logs.length > 0 && (
                <span className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full"
                  style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
                  {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
                </span>
              )}
            </div>

            {logs.length === 0 ? (
              <EmptyState message="No logs submitted yet this week" />
            ) : (
              <div className="divide-y divide-border-subtle">
                {logs.map((log) => (
                  <div key={log.id} className="flex gap-3 px-5 py-4">
                    <TimelineDot status={log.status} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-sm font-medium text-foreground">
                          {new Date(log.log_date).toLocaleDateString('en-US', {
                            weekday: 'long', month: 'short', day: 'numeric',
                          })}
                        </p>
                        <div className="flex items-center gap-2.5 flex-shrink-0 ml-3">
                          {log.hours_worked && (
                            <span className="text-xs text-foreground-subtle">{log.hours_worked}h</span>
                          )}
                          <StatusBadge status={log.status} />
                        </div>
                      </div>
                      <p className="text-sm text-foreground-muted leading-relaxed">{log.tasks_done}</p>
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