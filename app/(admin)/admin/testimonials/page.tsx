'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import FilterTabs from '@/components/ui/flitertabs'

const supabase = createClient()

interface Testimonial {
  id: string
  user_id: string
  initials: string
  role: string
  platform: string | null
  quote_text: string
  screenshot_url: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

type Filter = 'pending' | 'approved' | 'rejected' | 'all'

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    pending:  { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    approved: { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    rejected: { bg: '#fee2e2',              color: '#991b1b' },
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
  onClick, disabled, variant, children,
}: {
  onClick: () => void
  disabled: boolean
  variant: 'emerald' | 'red' | 'neutral'
  children: React.ReactNode
}) {
  const styles = {
    emerald: { background: 'var(--emerald-light)', color: 'var(--emerald)',          border: '0.5px solid var(--emerald)' },
    red:     { background: '#fee2e2',              color: '#991b1b',                 border: '0.5px solid #fca5a5' },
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

export default function AdminTestimonialsPage() {
  const [items, setItems]       = useState<Testimonial[]>([])
  const [filter, setFilter]     = useState<Filter>('pending')
  const [loading, setLoading]   = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      let query = supabase
        .from('testimonials')
        .select('*')
        .order('created_at', { ascending: false })

      if (filter !== 'all') query = query.eq('status', filter)

      const { data } = await query
      setItems(data ?? [])
      setLoading(false)
    }
    load()
  }, [filter])

  async function updateStatus(id: string, status: 'approved' | 'rejected') {
    setUpdating(id)
    const { error } = await supabase
      .from('testimonials')
      .update({ status })
      .eq('id', id)
    if (!error) {
      setItems(prev => prev.map(t => t.id === id ? { ...t, status } : t))
    }
    setUpdating(null)
  }

  const tabs: { value: Filter; label: string }[] = [
    { value: 'pending',  label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'all',      label: 'All' },
  ]

  const pendingCount = items.filter(t => t.status === 'pending').length

  return (
    <PageShell
      title="Testimonials"
      description="Review and approve user stories for the landing page carousel"
    >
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
            Testimonials
          </h3>
          {items.length > 0 && (
            <span
              className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full"
              style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}
            >
              {items.length} {items.length === 1 ? 'entry' : 'entries'}
              {filter === 'pending' && pendingCount > 0 ? ` · ${pendingCount} pending` : ''}
            </span>
          )}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState message={`No ${filter === 'all' ? '' : filter} testimonials`} />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
            {/* Column headers */}
            <div
              className="px-5 py-2.5 grid grid-cols-8 gap-4 text-[11px] font-medium uppercase tracking-widest"
              style={{ color: 'var(--foreground-subtle)', background: 'var(--surface-muted)' }}
            >
              <span>User</span>
              <span>Role · Platform</span>
              <span className="col-span-3">Quote</span>
              <span>Screenshot</span>
              <span>Status</span>
              <span>Actions</span>
            </div>

            {items.map(t => (
              <div
                key={t.id}
                className="px-5 py-4 grid grid-cols-8 gap-4 items-start"
              >
                {/* Initials avatar */}
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-bold flex-shrink-0"
                    style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}
                  >
                    {t.initials}
                  </div>
                </div>

                {/* Role + platform */}
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                    {t.role}
                  </p>
                  {t.platform && (
                    <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
                      {t.platform}
                    </p>
                  )}
                  <p className="text-[10px] mt-1" style={{ color: 'var(--foreground-subtle)' }}>
                    {new Date(t.created_at).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric',
                    })}
                  </p>
                </div>

                {/* Quote */}
                <p
                  className="text-sm leading-relaxed col-span-3 line-clamp-3"
                  style={{ color: 'var(--foreground-muted)' }}
                >
                  &ldquo;{t.quote_text}&rdquo;
                </p>

                {/* Screenshot thumbnail */}
                <a
                  href={t.screenshot_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-lg overflow-hidden border transition-opacity hover:opacity-80"
                  style={{ borderColor: 'var(--border)' }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={t.screenshot_url}
                    alt="Earnings screenshot"
                    className="w-full h-16 object-cover object-top"
                  />
                  <div
                    className="px-2 py-1 text-[10px] font-medium"
                    style={{ background: 'var(--surface-muted)', color: 'var(--foreground-subtle)' }}
                  >
                    View full ↗
                  </div>
                </a>

                {/* Status */}
                <div>
                  <StatusBadge status={t.status} />
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-1.5">
                  {t.status !== 'approved' && (
                    <ActionBtn
                      onClick={() => updateStatus(t.id, 'approved')}
                      disabled={updating === t.id}
                      variant="emerald"
                    >
                      Approve
                    </ActionBtn>
                  )}
                  {t.status !== 'rejected' && (
                    <ActionBtn
                      onClick={() => updateStatus(t.id, 'rejected')}
                      disabled={updating === t.id}
                      variant="red"
                    >
                      Reject
                    </ActionBtn>
                  )}
                  {t.status === 'rejected' && (
                    <ActionBtn
                      onClick={() => updateStatus(t.id, 'approved')}
                      disabled={updating === t.id}
                      variant="neutral"
                    >
                      Restore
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