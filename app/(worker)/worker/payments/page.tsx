'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import FilterTabs from '@/components/ui/flitertabs'
import type { Payment } from '@/types'
import TestimonialSubmission from '@/components/TestimonialSubmission'


// ─── Types ────────────────────────────────────────────────────────────────────

type PaymentMethod = 'bank_transfer' | 'crypto' | 'paypal' | 'airtm' | 'other'

interface PaymentDetails {
  id: string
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

function StatCard({
  label, value, sub, accent = 'gold',
}: {
  label: string; value: string | number; sub: string; accent?: 'gold' | 'emerald'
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

function PaymentBadge({ status }: { status: string }) {
  const styles: Record<string, { background: string; color: string }> = {
    completed:  { background: 'var(--emerald-light)', color: 'var(--emerald)' },
    pending:    { background: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    processing: { background: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    failed:     { background: 'var(--surface-muted)', color: 'var(--foreground-subtle)' },
  }
  const s = styles[status] ?? { background: 'var(--surface-muted)', color: 'var(--foreground-subtle)' }
  return (
    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full inline-block" style={s}>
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

function DetailCard({
  detail, onDelete, onSetPrimary,
}: {
  detail: PaymentDetails
  onDelete: (id: string) => void
  onSetPrimary: (id: string) => void
}) {
  function lines(): string[] {
    switch (detail.method) {
      case 'bank_transfer': return [
        detail.bank_name      && `Bank: ${detail.bank_name}`,
        detail.account_name   && `Name: ${detail.account_name}`,
        detail.account_number && `Account No: ${detail.account_number}`,
      ].filter(Boolean) as string[]
      case 'crypto': return [
        detail.wallet_network && `Network: ${detail.wallet_network}`,
        detail.wallet_address && `Address: ${detail.wallet_address}`,
      ].filter(Boolean) as string[]
      case 'paypal': return [`Email: ${detail.paypal_email}`]
      case 'airtm':  return [`Email: ${detail.airtm_email}`]
      case 'other':  return [
        detail.other_label   && `Method: ${detail.other_label}`,
        detail.other_details && detail.other_details,
      ].filter(Boolean) as string[]
    }
  }

  return (
    <div className="rounded-xl border p-4 flex justify-between items-start gap-4"
      style={{ background: 'var(--surface)', borderColor: detail.is_primary ? 'var(--gold)' : 'var(--border)' }}>
      <div className="flex gap-3 items-start">
        <div className="w-[3px] self-stretch rounded-full flex-shrink-0"
          style={{ background: detail.is_primary ? 'var(--gold)' : 'var(--border)' }} />
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
              {METHOD_LABELS[detail.method]}
            </span>
            {detail.is_primary && (
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
                Primary
              </span>
            )}
          </div>
          {lines().map((line, i) => (
            <p key={i} className="text-xs font-mono" style={{ color: 'var(--foreground-muted)' }}>{line}</p>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 flex-shrink-0">
        {!detail.is_primary && (
          <button onClick={() => onSetPrimary(detail.id)}
            className="text-[11px] px-3 py-1 rounded-lg border"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground-subtle)' }}>
            Set primary
          </button>
        )}
        <button onClick={() => onDelete(detail.id)}
          className="text-[11px] px-3 py-1 rounded-lg border"
          style={{ borderColor: 'var(--border)', color: 'var(--foreground-subtle)' }}>
          Remove
        </button>
      </div>
    </div>
  )
}

function AddDetailForm({ onSave, onCancel }: {
  onSave: (data: Omit<PaymentDetails, 'id' | 'is_primary'>) => void
  onCancel: () => void
}) {
  const [method, setMethod] = useState<PaymentMethod>('bank_transfer')
  const [fields, setFields] = useState<Record<string, string>>({})

  function set(key: string, val: string) {
    setFields(prev => ({ ...prev, [key]: val }))
  }

  const inputStyle = {
    background: 'var(--surface-muted)',
    borderColor: 'var(--border)',
    color: 'var(--foreground)',
  }

  return (
    <div className="rounded-xl border p-5 space-y-4"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>

      <div className="flex items-center gap-2">
        <div className="w-[3px] h-4 rounded-full" style={{ background: 'var(--gold)' }} />
        <h3 className="text-xs font-medium uppercase tracking-widest" style={{ color: 'var(--foreground-subtle)' }}>
          Add payment method
        </h3>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {(Object.keys(METHOD_LABELS) as PaymentMethod[]).map(m => (
          <button key={m} onClick={() => { setMethod(m); setFields({}) }}
            className="text-[11px] font-medium px-3 py-2 rounded-lg border transition-all"
            style={{
              background:  method === m ? 'var(--gold-light)' : 'var(--surface-muted)',
              borderColor: method === m ? 'var(--gold)'       : 'var(--border)',
              color:       method === m ? 'var(--gold-dark)'  : 'var(--foreground-subtle)',
            }}>
            {METHOD_LABELS[m]}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {method === 'bank_transfer' && <>
          <input placeholder="Bank name (e.g. GTBank, Zenith)"
            className="w-full text-sm rounded-lg border px-3 py-2.5 outline-none"
            style={inputStyle}
            onChange={e => set('bank_name', e.target.value)} />
          <input placeholder="Account name"
            className="w-full text-sm rounded-lg border px-3 py-2.5 outline-none"
            style={inputStyle}
            onChange={e => set('account_name', e.target.value)} />
          <input placeholder="Account number"
            className="w-full text-sm rounded-lg border px-3 py-2.5 outline-none font-mono"
            style={inputStyle}
            onChange={e => set('account_number', e.target.value)} />
        </>}

        {method === 'crypto' && <>
          <div className="grid grid-cols-3 gap-2">
            {['TRC20', 'ERC20', 'BEP20'].map(net => (
              <button key={net} onClick={() => set('wallet_network', net)}
                className="text-[11px] font-medium px-3 py-2 rounded-lg border transition-all"
                style={{
                  background:  fields.wallet_network === net ? 'var(--gold-light)' : 'var(--surface-muted)',
                  borderColor: fields.wallet_network === net ? 'var(--gold)'       : 'var(--border)',
                  color:       fields.wallet_network === net ? 'var(--gold-dark)'  : 'var(--foreground-subtle)',
                }}>
                {net}
              </button>
            ))}
          </div>
          <input placeholder="USDT wallet address"
            className="w-full text-sm rounded-lg border px-3 py-2.5 outline-none font-mono"
            style={inputStyle}
            onChange={e => set('wallet_address', e.target.value)} />
          <p className="text-[11px]" style={{ color: 'var(--foreground-subtle)' }}>
            Double-check the network — sending to the wrong network results in permanent loss.
          </p>
        </>}

        {method === 'paypal' && (
          <input placeholder="PayPal email address" type="email"
            className="w-full text-sm rounded-lg border px-3 py-2.5 outline-none"
            style={inputStyle}
            onChange={e => set('paypal_email', e.target.value)} />
        )}

        {method === 'airtm' && (
          <input placeholder="AirTM email address" type="email"
            className="w-full text-sm rounded-lg border px-3 py-2.5 outline-none"
            style={inputStyle}
            onChange={e => set('airtm_email', e.target.value)} />
        )}

        {method === 'other' && <>
          <input placeholder="Method name (e.g. Wise, Skrill, Remitly)"
            className="w-full text-sm rounded-lg border px-3 py-2.5 outline-none"
            style={inputStyle}
            onChange={e => set('other_label', e.target.value)} />
          <textarea placeholder="Payment instructions / account details" rows={3}
            className="w-full text-sm rounded-lg border px-3 py-2.5 outline-none resize-none"
            style={inputStyle}
            onChange={e => set('other_details', e.target.value)} />
        </>}
      </div>

      <div className="flex gap-2">
        <button onClick={() => onSave({ method, ...fields } as Omit<PaymentDetails, 'id' | 'is_primary'>)}
          className="text-sm font-medium px-4 py-2 rounded-lg"
          style={{ background: 'var(--gold)', color: 'var(--gold-foreground, #fff)' }}>
          Save method
        </button>
        <button onClick={onCancel}
          className="text-sm px-4 py-2 rounded-lg border"
          style={{ borderColor: 'var(--border)', color: 'var(--foreground-subtle)' }}>
          Cancel
        </button>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function WorkerPaymentsPage() {
  const supabase = createClient()
  const [payments, setPayments] = useState<Payment[]>([])
  const [details, setDetails] = useState<PaymentDetails[]>([])
  const [pendingFromLogs, setPendingFromLogs] = useState(0)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'history' | 'payout_details'>('history')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [userId, setUserId] = useState<string>('')
  const [fullName, setFullName] = useState<string>('')
  const hasCompletedPayment = payments.some(p => p.status === 'completed')

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      setUserId(user.id)

      const { data: matchData } = await supabase
        .from('matches')
        .select('id, contracts(id, hourly_rate)')
        .eq('worker_id', user.id)
        .eq('status', 'active')
        .single()

      const contract = Array.isArray(matchData?.contracts)
        ? matchData.contracts[0]
        : (matchData?.contracts as { id: string; hourly_rate: number } | null | undefined)

      const ws = weekStart()
      const today = new Date().toISOString().split('T')[0]

      const [{ data: paymentsData }, { data: detailsData }, { data: logsData }, { data: profileData }] = await Promise.all([
        contract
          ? supabase.from('payments').select('*').eq('contract_id', contract.id).order('payment_date', { ascending: false })
          : Promise.resolve({ data: [] }),
        supabase.from('payment_details').select('*').eq('user_id', user.id).order('is_primary', { ascending: false }),
        contract
          ? supabase.from('daily_logs').select('hours_worked').eq('contract_id', contract.id).gte('log_date', ws).lte('log_date', today).neq('status', 'disputed')
          : Promise.resolve({ data: [] }),
        supabase.from('profiles').select('full_name').eq('id', user.id).single(),
      ])

      setFullName((profileData as any)?.full_name ?? '')

      // Calculate pending from this week's logs (30% worker share)
      const hoursThisWeek = (logsData ?? []).reduce((s: number, l: any) => s + (l.hours_worked ?? 0), 0)
      const grossThisWeek = contract ? hoursThisWeek * contract.hourly_rate : 0
      setPendingFromLogs(grossThisWeek * 0.30)

      setPayments(paymentsData ?? [])
      setDetails(detailsData ?? [])
      setLoading(false)
    }
    load()
  }, [])

  async function handleSave(data: Omit<PaymentDetails, 'id' | 'is_primary'>) {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const isFirst = details.length === 0
    const { data: inserted, error } = await supabase
      .from('payment_details')
      .insert({ ...data, user_id: user.id, is_primary: isFirst })
      .select()
      .single()
    if (!error && inserted) {
      setDetails(prev => isFirst ? [inserted] : [...prev, inserted])
      setShowForm(false)
    }
    setSaving(false)
  }

  async function handleDelete(id: string) {
    await supabase.from('payment_details').delete().eq('id', id)
    setDetails(prev => {
      const remaining = prev.filter(d => d.id !== id)
      if (prev.find(d => d.id === id)?.is_primary && remaining.length > 0) {
        remaining[0].is_primary = true
        supabase.from('payment_details').update({ is_primary: true }).eq('id', remaining[0].id)
      }
      return remaining
    })
  }

  async function handleSetPrimary(id: string) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('payment_details').update({ is_primary: false }).eq('user_id', user.id)
    await supabase.from('payment_details').update({ is_primary: true }).eq('id', id)
    setDetails(prev => prev.map(d => ({ ...d, is_primary: d.id === id })))
  }

  const totalEarned    = payments.filter(p => p.status === 'completed').reduce((s, p) => s + p.worker_share, 0)
  const completedCount = payments.filter(p => p.status === 'completed').length

  const tabs = [
    { value: 'history'        as const, label: 'History' },
    { value: 'payout_details' as const, label: `Payout Details${details.length === 0 ? ' ⚠' : ''}` },
  ]

  if (loading) return <PageShell title="Payments"><LoadingSpinner /></PageShell>

  return (
    <PageShell title="Payments" description="Your earnings history">

      {details.length === 0 && (
        <div className="rounded-xl px-5 py-4 mb-6 flex items-center gap-3 border"
          style={{ background: 'var(--gold-light)', borderColor: 'var(--gold)' }}>
          <span style={{ color: 'var(--gold-dark)' }}>⚠</span>
          <p className="text-sm" style={{ color: 'var(--gold-dark)' }}>
            You haven&apos;t added payout details yet. Admin won&apos;t know where to send your payment.
          </p>
          <button className="ml-auto text-sm font-medium underline" style={{ color: 'var(--gold-dark)' }}
            onClick={() => setActiveTab('payout_details')}>
            Add now
          </button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Total earned"  value={`$${totalEarned.toFixed(2)}`}      sub="All time"              accent="emerald" />
        <StatCard label="Pending"       value={`$${pendingFromLogs.toFixed(2)}`}   sub="This week (unpaid)"    accent="gold" />
        <StatCard label="Total payouts" value={completedCount}                     sub="Completed payments"    accent="gold" />
      </div>

      <FilterTabs tabs={tabs} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'history' && (
        <div className="rounded-xl border overflow-hidden"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2 px-5 py-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="w-[3px] h-4 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
            <h3 className="text-xs font-medium uppercase tracking-widest" style={{ color: 'var(--foreground-subtle)' }}>
              Payment history
            </h3>
            {payments.length > 0 && (
              <span className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full"
                style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
                {payments.length} {payments.length === 1 ? 'record' : 'records'}
              </span>
            )}
          </div>

          {payments.length === 0 ? (
            <EmptyState message="No payments yet. Payouts happen every Wednesday." />
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
              <div className="px-5 py-2.5 grid grid-cols-5 gap-4 text-[11px] font-medium uppercase tracking-widest"
                style={{ color: 'var(--foreground-subtle)', background: 'var(--surface-muted)' }}>
                <span>Date</span><span>Gross</span><span>Your share</span><span>Hours</span><span>Status</span>
              </div>
              {payments.map(payment => (
                <div key={payment.id} className="px-5 py-4 grid grid-cols-5 gap-4 items-center">
                  <span className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                    {new Date(payment.payment_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  <span className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                    ${payment.gross_amount.toFixed(2)}
                  </span>
                  <span className="text-sm font-medium"
                    style={{ color: payment.status === 'completed' ? 'var(--emerald)' : 'var(--foreground)' }}>
                    ${payment.worker_share.toFixed(2)}
                  </span>
                  <span className="text-sm" style={{ color: 'var(--foreground-subtle)' }}>
                    {payment.gross_amount > 0
                      ? `${((payment.worker_share / payment.gross_amount) * 100).toFixed(0)}% of gross`
                      : '—'}
                  </span>
                  <PaymentBadge status={payment.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'payout_details' && (
        <div className="space-y-4">
          <div className="rounded-xl px-5 py-4 border"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
            <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
              Add the account(s) where you&apos;d like to receive your weekly share. Admin uses these details to send your payment every Wednesday.
              Workers typically receive via <strong>bank transfer (NGN)</strong>, but crypto and other options are supported.
            </p>
          </div>

          {details.map(d => (
            <DetailCard key={d.id} detail={d} onDelete={handleDelete} onSetPrimary={handleSetPrimary} />
          ))}

          {showForm ? (
            <AddDetailForm onSave={handleSave} onCancel={() => setShowForm(false)} />
          ) : (
            <button onClick={() => setShowForm(true)}
              className="w-full rounded-xl border py-3 text-sm font-medium transition-all"
              style={{ borderColor: 'var(--border)', borderStyle: 'dashed', color: 'var(--foreground-subtle)', background: 'transparent' }}>
              + Add payment method
            </button>
          )}
        </div>
      )}

      <div className="mt-6">
        <TestimonialSubmission
          userId={userId}
          fullName={fullName}
          role="worker"
          hasCompletedPayment={hasCompletedPayment}
        />
      </div>

    </PageShell>
  )
}