'use client'

// app/notifications/settings/page.tsx

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, LoadingSpinner } from '@/components/ui'
import Link from 'next/link'
import {
  type NotificationPreferences,
  type NotificationType,
  NOTIFICATION_META,
} from '@/lib/notifications'

const supabase = createClient()

const ALL_TYPES = Object.keys(NOTIFICATION_META) as NotificationType[]

// ── Toggle row ───────────────────────────────────────────────────────────────

function PreferenceRow({
  type,
  enabled,
  onChange,
  saving,
}: {
  type: NotificationType
  enabled: boolean
  onChange: (type: NotificationType, value: boolean) => void
  saving: boolean
}) {
  const meta = NOTIFICATION_META[type]

  return (
    <div
      className="flex items-center justify-between px-5 py-4"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-xl flex-shrink-0">{meta.icon}</span>
        <div className="min-w-0">
          <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
            {meta.label}
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
            {meta.description}
          </p>
        </div>
      </div>

      {/* Toggle */}
      <button
        onClick={() => onChange(type, !enabled)}
        disabled={saving}
        role="switch"
        aria-checked={enabled}
        className="flex-shrink-0 ml-4 relative rounded-full transition-all disabled:opacity-40"
        style={{
          width: 40,
          height: 22,
          background: enabled ? 'var(--gold)' : 'var(--surface-muted)',
          border: `1.5px solid ${enabled ? 'var(--gold)' : 'var(--border)'}`,
        }}
      >
        <span
          className="absolute top-[2px] rounded-full transition-transform"
          style={{
            left: 2,
            width: 14,
            height: 14,
            background: '#fff',
            transform: enabled ? 'translateX(18px)' : 'translateX(0)',
            boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
          }}
        />
      </button>
    </div>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function NotificationSettingsPage() {
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (data) {
        setPrefs(data)
      } else {
        // Row should exist via trigger, but insert as fallback
        const { data: inserted } = await supabase
          .from('notification_preferences')
          .insert({ user_id: user.id })
          .select()
          .single()
        if (inserted) setPrefs(inserted)
      }
      setLoading(false)
    }
    load()
  }, [])

  async function handleChange(type: NotificationType, value: boolean) {
    if (!prefs) return
    const updated = { ...prefs, [type]: value, updated_at: new Date().toISOString() }
    setPrefs(updated)
    setSaving(true)
    await supabase
      .from('notification_preferences')
      .update({ [type]: value })
      .eq('user_id', prefs.user_id)
    setSaving(false)
    setSavedAt(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }))
  }

  async function handleToggleAll(value: boolean) {
    if (!prefs) return
    const patch: Partial<NotificationPreferences> = {}
    ALL_TYPES.forEach(t => { patch[t] = value })
    const updated = { ...prefs, ...patch, updated_at: new Date().toISOString() }
    setPrefs(updated)
    setSaving(true)
    await supabase
      .from('notification_preferences')
      .update(patch)
      .eq('user_id', prefs.user_id)
    setSaving(false)
    setSavedAt(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }))
  }

  const allEnabled = prefs ? ALL_TYPES.every(t => prefs[t]) : false
  const noneEnabled = prefs ? ALL_TYPES.every(t => !prefs[t]) : false

  if (loading) return <PageShell title="Notification settings"><LoadingSpinner /></PageShell>

  return (
    <PageShell
      title="Notification settings"
      description="Choose which notifications you want to receive"
      action={
        <Link
          href="/notifications"
          className="text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors"
          style={{ borderColor: 'var(--border)', color: 'var(--foreground-muted)' }}
        >
          ← Back to notifications
        </Link>
      }
    >
      <div className="max-w-2xl">
        {/* Top controls */}
        <div
          className="flex items-center justify-between rounded-xl border px-5 py-3 mb-4"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-3">
            {saving ? (
              <span className="text-xs" style={{ color: 'var(--foreground-subtle)' }}>
                Saving…
              </span>
            ) : savedAt ? (
              <span className="text-xs" style={{ color: 'var(--emerald)' }}>
                ✓ Saved at {savedAt}
              </span>
            ) : (
              <span className="text-xs" style={{ color: 'var(--foreground-subtle)' }}>
                Changes save automatically
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleToggleAll(true)}
              disabled={allEnabled || saving}
              className="text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors disabled:opacity-40"
              style={{ borderColor: 'var(--border)', color: 'var(--foreground-subtle)' }}
            >
              Enable all
            </button>
            <button
              onClick={() => handleToggleAll(false)}
              disabled={noneEnabled || saving}
              className="text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors disabled:opacity-40"
              style={{ borderColor: 'var(--border)', color: 'var(--foreground-subtle)' }}
            >
              Disable all
            </button>
          </div>
        </div>

        {/* Preference list */}
        <div
          className="rounded-xl border overflow-hidden"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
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
              Notification types
            </h3>
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
            {prefs && ALL_TYPES.map(type => (
              <PreferenceRow
                key={type}
                type={type}
                enabled={prefs[type]}
                onChange={handleChange}
                saving={saving}
              />
            ))}
          </div>
        </div>
      </div>
    </PageShell>
  )
}