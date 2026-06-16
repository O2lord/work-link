'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import FilterTabs from '@/components/ui/flitertabs'
import PaymentCard from '@/components/admin/PaymentCard'
import type { Payment } from '@/types'

// ─── Types ────────────────────────────────────────────────────────────────────

type PaymentMethod = 'bank_transfer' | 'crypto' | 'paypal' | 'airtm' | 'other'

interface PaymentDetail {
  id: string
  user_id: string
  method: PaymentMethod
  bank_name?: string
  account_number?: string
  account_name?: string
  wallet_address?: string
  wallet_network?: string
  paypal_email?: string
  airtm_email?: string
  other_label?: string
  other_details?: string
  is_primary: boolean
}

interface ContractSummary {
  contract_id: string
  match_id: string
  hourly_rate: number
  owner_name: string
  worker_name: string
  owner_user_id: string
  worker_user_id: string
  hours_this_week: number
  days_logged: number
  gross_amount: number
  worker_share: number
  owner_share: number
  platform_fee: number
  already_paid: boolean
  worker_details: PaymentDetail | null
  owner_details: PaymentDetail | null
}

interface ContractMatchRow {
  owner_id: string
  worker_id: string
  owner:  { full_name: string }[] | null
  worker: { full_name: string }[] | null
}

interface ContractRow {
  id: string
  match_id: string
  hourly_rate: number
  matches: ContractMatchRow[] | null
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function weekStart() {
  const today = new Date()
  const day = today.getDay()
  const diff = day === 0 ? 6 : day - 1
  const start = new Date(today)
  start.setDate(today.getDate() - diff)
  return start.toISOString().split('T')[0]
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({
  label, value, sub, accent = 'gold',
}: {
  label: string; value: string; sub: string; accent?: 'gold' | 'emerald'
}) {
  return (
    <div className="flex gap-3 items-stretch rounded-xl border p-4"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
      <div className="w-[3px] rounded-full flex-shrink-0"
        style={{ background: accent === 'gold' ? 'var(--gold)' : 'var(--emerald)' }} />
      <div>
        <p className="text-[11px] font-medium uppercase tracking-widest mb-1"
          style={{ color: 'var(--foreground-subtle)' }}>{label}</p>
        <p className="text-[22px] font-medium leading-none"
          style={{ color: accent === 'gold' ? 'var(--gold-dark)' : 'var(--foreground)' }}>{value}</p>
        <p className="text-xs mt-1" style={{ color: 'var(--foreground-subtle)' }}>{sub}</p>
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    completed:  { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    pending:    { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    processing: { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
  }
  const s = map[status] ?? { bg: 'var(--surface-muted)', color: 'var(--foreground-subtle)' }
  return (
    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full inline-block"
      style={{ background: s.bg, color: s.color }}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

const METHOD_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: 'Bank Transfer',
  crypto:        'Crypto (USDT)',
  paypal:        'PayPal',
  airtm:         'AirTM',
  other:         'Other',
}

function PaymentDetailBlock({ label, detail }: { label: string; detail: PaymentDetail | null }) {
  if (!detail) {
    return (
      <div className="rounded-lg border px-3 py-2.5"
        style={{ borderColor: 'var(--border)', background: 'var(--surface-muted)' }}>
        <p className="text-[11px] font-medium uppercase tracking-widest mb-1"
          style={{ color: 'var(--foreground-subtle)' }}>{label}</p>
        <p className="text-xs" style={{ color: 'var(--foreground-subtle)' }}>⚠ No payout details submitted</p>
      </div>
    )
  }

  function lines(): string[] {
    switch (detail!.method) {
      case 'bank_transfer': return [
        detail!.bank_name      && `Bank: ${detail!.bank_name}`,
        detail!.account_name   && `Name: ${detail!.account_name}`,
        detail!.account_number && `Account: ${detail!.account_number}`,
      ].filter(Boolean) as string[]
      case 'crypto': return [
        detail!.wallet_network && `Network: ${detail!.wallet_network}`,
        detail!.wallet_address && `Address: ${detail!.wallet_address}`,
      ].filter(Boolean) as string[]
      case 'paypal': return [`PayPal: ${detail!.paypal_email}`]
      case 'airtm':  return [`AirTM: ${detail!.airtm_email}`]
      case 'other':  return [
        detail!.other_label   && `Via: ${detail!.other_label}`,
        detail!.other_details && detail!.other_details,
      ].filter(Boolean) as string[]
    }
  }

  return (
    <div className="rounded-lg border px-3 py-2.5"
      style={{ borderColor: 'var(--border)', background: 'var(--surface-muted)' }}>
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-[11px] font-medium uppercase tracking-widest"
          style={{ color: 'var(--foreground-subtle)' }}>{label}</p>
        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded"
          style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
          {METHOD_LABELS[detail.method]}
        </span>
      </div>
      {lines().map((line, i) => (
        <p key={i} className="text-xs font-mono leading-relaxed" style={{ color: 'var(--foreground)' }}>{line}</p>
      ))}
    </div>
  )
}

function ContractDisburseCard({
  summary, onDisburse, disbursing,
}: {
  summary: ContractSummary
  onDisburse: (contractId: string, note: string) => Promise<void>
  disbursing: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const missingDetails = !summary.worker_details || !summary.owner_details

  return (
    <div className="rounded-xl border overflow-hidden"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
      <PaymentCard
        contractId={summary.contract_id}
        ownerName={summary.owner_name}
        workerName={summary.worker_name}
        daysLogged={summary.days_logged}
        hoursThisWeek={summary.hours_this_week}
        hourlyRate={summary.hourly_rate}
        grossAmount={summary.gross_amount}
        workerShare={summary.worker_share}
        ownerShare={summary.owner_share}
        platformFee={summary.platform_fee}
        alreadyPaid={summary.already_paid}
        disbursing={disbursing}
        onDisburse={onDisburse}
      />
      <div className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          onClick={() => setExpanded(e => !e)}
          className="w-full flex items-center justify-between px-5 py-3 text-left"
        >
          <div className="flex items-center gap-2">
            <div className="w-[3px] h-3.5 rounded-full" style={{ background: 'var(--gold)' }} />
            <span className="text-[11px] font-medium uppercase tracking-widest"
              style={{ color: 'var(--foreground-subtle)' }}>
              Payout destinations
            </span>
            {missingDetails && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded"
                style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
                Incomplete
              </span>
            )}
          </div>
          <span className="text-xs" style={{ color: 'var(--foreground-subtle)' }}>
            {expanded ? '▲' : '▼'}
          </span>
        </button>
        {expanded && (
          <div className="px-5 pb-4 grid grid-cols-2 gap-3">
            <PaymentDetailBlock label="Worker receives" detail={summary.worker_details} />
            <PaymentDetailBlock label="Owner receives"  detail={summary.owner_details} />
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminPaymentsPage() {
  const supabase = useMemo(() => createClient(), [])

  const [summaries, setSummaries]       = useState<ContractSummary[]>([])
  const [pastPayments, setPastPayments] = useState<Payment[]>([])
  const [loading, setLoading]           = useState(true)
  const [activeTab, setActiveTab]       = useState<'disburse' | 'history'>('disburse')

  // Tracks contract IDs that currently have a disbursement request in flight,
  // so the Disburse button can be disabled and rapid double-clicks can't
  // trigger two inserts before either one resolves.
  const [disbursingIds, setDisbursingIds] = useState<Set<string>>(new Set())

  const WORKER_SHARE = 0.30
  const OWNER_SHARE  = 0.40
  const PLATFORM_FEE = 0.30

  useEffect(() => {
    async function load() {
      const today = new Date().toISOString().split('T')[0]
      const ws    = weekStart()

      const { data: contractsRaw } = await supabase
        .from('contracts')
        .select(`
          id, match_id, hourly_rate,
          matches(
            owner_id, worker_id,
            owner:profiles!matches_owner_id_fkey(full_name),
            worker:profiles!matches_worker_id_fkey(full_name)
          )
        `)
        .eq('status', 'active')

      if (!contractsRaw) { setLoading(false); return }

      const contracts = contractsRaw as unknown as ContractRow[]

      const summaryPromises = contracts.map(async (contract) => {
        const match = Array.isArray(contract.matches)
          ? contract.matches[0]
          : contract.matches

        const ownerUserId  = match?.owner_id
        const workerUserId = match?.worker_id
        const ownerName  = Array.isArray(match?.owner)
          ? match.owner[0]?.full_name
          : (match?.owner as { full_name: string } | null)?.full_name
        const workerName = Array.isArray(match?.worker)
          ? match.worker[0]?.full_name
          : (match?.worker as { full_name: string } | null)?.full_name

        const [
          { data: logs },
          { data: existingPayments },
          { data: workerDetailsData },
          { data: ownerDetailsData },
        ] = await Promise.all([
          supabase.from('daily_logs').select('hours_worked, status')
            .eq('contract_id', contract.id)
            .gte('log_date', ws)
            .lte('log_date', today)
            .neq('status', 'disputed'),
          // Check for any payment THIS WEEK, not just today.
          // NOTE: use .limit(1) instead of .maybeSingle(). If duplicate rows
          // ever exist for the same (contract_id, payment_date), .maybeSingle()
          // returns an error + null data, which made already_paid silently
          // evaluate to false and re-opened the Disburse button.
          supabase.from('payments').select('id')
            .eq('contract_id', contract.id)
            .gte('payment_date', ws)
            .lte('payment_date', today)
            .limit(1),
          workerUserId
            ? supabase.from('payment_details').select('*').eq('user_id', workerUserId).eq('is_primary', true).maybeSingle()
            : Promise.resolve({ data: null }),
          ownerUserId
            ? supabase.from('payment_details').select('*').eq('user_id', ownerUserId).eq('is_primary', true).maybeSingle()
            : Promise.resolve({ data: null }),
        ])

        const hours = (logs ?? []).reduce(
          (sum: number, l: { hours_worked: number | null }) => sum + (l.hours_worked ?? 0), 0
        )
        const gross = hours * contract.hourly_rate

        return {
          contract_id:     contract.id,
          match_id:        contract.match_id,
          hourly_rate:     contract.hourly_rate,
          owner_name:      ownerName  ?? 'Unknown',
          worker_name:     workerName ?? 'Unknown',
          owner_user_id:   ownerUserId  ?? '',
          worker_user_id:  workerUserId ?? '',
          hours_this_week: hours,
          days_logged:     (logs ?? []).length,
          gross_amount:    gross,
          worker_share:    gross * WORKER_SHARE,
          owner_share:     gross * OWNER_SHARE,
          platform_fee:    gross * PLATFORM_FEE,
          already_paid:    (existingPayments ?? []).length > 0,
          worker_details:  (workerDetailsData as PaymentDetail | null) ?? null,
          owner_details:   (ownerDetailsData  as PaymentDetail | null) ?? null,
        } satisfies ContractSummary
      })

      const [resolvedSummaries, { data: payments }] = await Promise.all([
        Promise.all(summaryPromises),
        supabase.from('payments').select('*').order('payment_date', { ascending: false }).limit(50),
      ])

      setSummaries(resolvedSummaries)
      setPastPayments(payments ?? [])
      setLoading(false)
    }
    load()
  }, [supabase])

  async function handleDisburse(contractId: string, note: string) {
    // Ignore rapid re-clicks while a request for this contract is already in flight.
    if (disbursingIds.has(contractId)) return

    const summary = summaries.find(s => s.contract_id === contractId)
    if (!summary || summary.already_paid) return // guard: already paid in state

    setDisbursingIds(prev => new Set(prev).add(contractId))

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const today = new Date().toISOString().split('T')[0]
      const ws    = weekStart()

      // Double-check DB before inserting to prevent race conditions / duplicate clicks.
      // .limit(1) avoids the .maybeSingle() failure mode if duplicates exist.
      const { data: existing } = await supabase
        .from('payments')
        .select('id')
        .eq('contract_id', contractId)
        .gte('payment_date', ws)
        .lte('payment_date', today)
        .limit(1)

      if (existing && existing.length > 0) {
        setSummaries(prev =>
          prev.map(s => s.contract_id === contractId ? { ...s, already_paid: true } : s)
        )
        return
      }

      const { error } = await supabase.from('payments').insert({
        contract_id:  summary.contract_id,
        payment_date: today,
        gross_amount: summary.gross_amount,
        worker_share: summary.worker_share,
        owner_share:  summary.owner_share,
        platform_fee: summary.platform_fee,
        status:       'completed',
        notes:        note || null,
        processed_by: user.id,
      })

      if (!error) {
        setSummaries(prev =>
          prev.map(s => s.contract_id === contractId ? { ...s, already_paid: true } : s)
        )
        return
      }

      if (error.code === '23505') {
        // Unique constraint on (contract_id, payment_date) caught a race —
        // another request (e.g. the assigned account manager) already inserted
        // this payment first. Not a failure from the admin's perspective.
        setSummaries(prev =>
          prev.map(s => s.contract_id === contractId ? { ...s, already_paid: true } : s)
        )
      } else {
        console.error('Failed to record payment:', error)
        alert(`Failed to record payment: ${error.message}`)
      }
    } finally {
      setDisbursingIds(prev => {
        const next = new Set(prev)
        next.delete(contractId)
        return next
      })
    }
  }

  const totalGross    = summaries.reduce((sum, s) => sum + s.gross_amount, 0)
  const totalWorker   = summaries.reduce((sum, s) => sum + s.worker_share, 0)
  const totalOwner    = summaries.reduce((sum, s) => sum + s.owner_share,  0)
  const totalPlatform = summaries.reduce((sum, s) => sum + s.platform_fee, 0)
  const unpaidCount   = summaries.filter(s => !s.already_paid && s.gross_amount > 0).length
  const missingCount  = summaries.filter(s => !s.already_paid && (!s.worker_details || !s.owner_details)).length
  const isWednesday   = new Date().getDay() === 3

  const tabs = [
    { value: 'disburse' as const, label: `Disburse${unpaidCount > 0 ? ` (${unpaidCount})` : ''}` },
    { value: 'history'  as const, label: 'History' },
  ]

  if (loading) return <PageShell title="Payments"><LoadingSpinner /></PageShell>

  return (
    <PageShell title="Payments" description="Wednesday disbursement panel">

      {!isWednesday && (
        <div className="rounded-xl px-5 py-4 mb-4 flex items-center gap-3 border"
          style={{ background: 'var(--gold-light)', borderColor: 'var(--gold)' }}>
          <span style={{ color: 'var(--gold-dark)' }}>⚠</span>
          <p className="text-sm" style={{ color: 'var(--gold-dark)' }}>
            Today is not Wednesday. Payments are typically processed on Wednesdays. You can still disburse manually if needed.
          </p>
        </div>
      )}

      {missingCount > 0 && activeTab === 'disburse' && (
        <div className="rounded-xl px-5 py-4 mb-4 flex items-center gap-3 border"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <span style={{ color: 'var(--foreground-subtle)' }}>ℹ</span>
          <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
            <strong>{missingCount}</strong> contract{missingCount > 1 ? 's have' : ' has'} users
            who haven&apos;t submitted payout details. Expand &quot;Payout destinations&quot; on each card to see who is missing.
          </p>
        </div>
      )}

      <FilterTabs tabs={tabs} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'disburse' ? (
        <>
          <div className="grid grid-cols-4 gap-4 mb-6">
            <StatCard label="Total gross"   value={`$${totalGross.toFixed(2)}`}    sub="This week"    accent="gold" />
            <StatCard label="Workers total" value={`$${totalWorker.toFixed(2)}`}   sub="30% of gross" accent="gold" />
            <StatCard label="Owners total"  value={`$${totalOwner.toFixed(2)}`}    sub="40% of gross" accent="emerald" />
            <StatCard label="Platform fee"  value={`$${totalPlatform.toFixed(2)}`} sub="30% of gross" accent="gold" />
          </div>

          {summaries.length === 0 ? (
            <div className="rounded-xl border" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
              <EmptyState message="No active contracts to pay out" />
            </div>
          ) : (
            <div className="space-y-4">
              {summaries.map(summary => (
                <ContractDisburseCard
                  key={summary.contract_id}
                  summary={summary}
                  onDisburse={handleDisburse}
                  disbursing={disbursingIds.has(summary.contract_id)}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl border overflow-hidden"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2 px-5 py-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="w-[3px] h-4 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
            <h3 className="text-xs font-medium uppercase tracking-widest" style={{ color: 'var(--foreground-subtle)' }}>
              Payment history
            </h3>
            {pastPayments.length > 0 && (
              <span className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full"
                style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
                {pastPayments.length} records
              </span>
            )}
          </div>

          {pastPayments.length === 0 ? (
            <EmptyState message="No payments processed yet" />
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
              <div className="px-5 py-2.5 grid grid-cols-6 gap-4 text-[11px] font-medium uppercase tracking-widest"
                style={{ color: 'var(--foreground-subtle)', background: 'var(--surface-muted)' }}>
                <span>Date</span><span>Gross</span><span>Worker</span><span>Owner</span><span>Platform</span><span>Status</span>
              </div>
              {pastPayments.map(payment => (
                <div key={payment.id} className="px-5 py-3.5 grid grid-cols-6 gap-4 items-center">
                  <span className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                    {new Date(payment.payment_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>${payment.gross_amount.toFixed(2)}</span>
                  <span className="text-sm" style={{ color: 'var(--emerald)' }}>${payment.worker_share.toFixed(2)}</span>
                  <span className="text-sm" style={{ color: 'var(--gold-dark)' }}>${payment.owner_share.toFixed(2)}</span>
                  <span className="text-sm" style={{ color: 'var(--foreground-subtle)' }}>${payment.platform_fee.toFixed(2)}</span>
                  <StatusBadge status={payment.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </PageShell>
  )
}