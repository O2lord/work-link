'use client'

// app/notifications/page.tsx

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import Link from 'next/link'
import {
  type Notification,
  type NotificationType,
  NOTIFICATION_META,
  timeAgo,
} from '@/lib/notifications'

const supabase = createClient()

async function fetchAllNotifications(userId: string): Promise<Notification[]> {
  const { data } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100)
  return data ?? []
}

// ── Filter tabs ──────────────────────────────────────────────────────────────

type Filter = 'all' | 'unread'

function FilterTab({
  label, active, onClick, count,
}: {
  label: string
  active: boolean
  onClick: () => void
  count?: number
}) {
  return (
    <button
      onClick={onClick}
      className="text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
      style={{
        background: active ? 'var(--gold)' : 'var(--surface-muted)',
        color: active ? '#fff' : 'var(--foreground-subtle)',
        border: `1px solid ${active ? 'var(--gold)' : 'var(--border)'}`,
      }}
    >
      {label}
      {count !== undefined && count > 0 && (
        <span className="ml-1.5 opacity-80">{count}</span>
      )}
    </button>
  )
}

// ── Single notification row ──────────────────────────────────────────────────

function NotificationRow({
  notification,
  onMarkRead,
}: {
  notification: Notification
  onMarkRead: (id: string) => void
}) {
  const meta = NOTIFICATION_META[notification.type as NotificationType]
  const isUnread = !notification.read_at

  const content = (
    <div
      className="flex items-start gap-3 px-5 py-4 transition-colors"
      style={{
        background: isUnread ? 'var(--gold-light)' : 'transparent',
        cursor: notification.link ? 'pointer' : 'default',
      }}
    >
      <div
        className="flex items-center justify-center rounded-full flex-shrink-0 text-base"
        style={{
          width: 36,
          height: 36,
          background: isUnread ? 'rgba(201,153,58,0.15)' : 'var(--surface-muted)',
        }}
      >
        {meta?.icon ?? '🔔'}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <p
            className="text-sm leading-snug"
            style={{ color: 'var(--foreground)', fontWeight: isUnread ? 600 : 400 }}
          >
            {notification.title}
          </p>
          <span
            className="text-[11px] flex-shrink-0 mt-0.5"
            style={{ color: 'var(--foreground-subtle)' }}
          >
            {timeAgo(notification.created_at)}
          </span>
        </div>
        <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--foreground-muted)' }}>
          {notification.body}
        </p>
      </div>

      <div className="flex flex-col items-center gap-2 flex-shrink-0 mt-0.5">
        {isUnread && (
          <>
            <div className="w-2 h-2 rounded-full" style={{ background: 'var(--gold)' }} />
            <button
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onMarkRead(notification.id)
              }}
              className="text-[10px] font-medium transition-opacity hover:opacity-70"
              style={{ color: 'var(--gold-dark)' }}
            >
              Mark read
            </button>
          </>
        )}
      </div>
    </div>
  )

  if (notification.link) {
    return (
      <Link
        href={notification.link}
        onClick={() => { if (isUnread) onMarkRead(notification.id) }}
        className="block hover:opacity-95 transition-opacity"
      >
        {content}
      </Link>
    )
  }

  return <div>{content}</div>
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('all')
  const [markingAll, setMarkingAll] = useState(false)

  useEffect(() => {
    let cancelled = false
    let channelCleanup: (() => void) | undefined

    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || cancelled) return

      // Initial fetch — setState inside async IIFE, not the effect body directly
      const initial = await fetchAllNotifications(user.id)
      if (!cancelled) {
        setNotifications(initial)
        setLoading(false)
      }

      // Realtime — setState only called inside subscription callback
      // setNotifications / setLoading are stable (useState setter identity never changes)
      const channel = supabase
        .channel('notifications-page')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`,
          },
          async () => {
            const fresh = await fetchAllNotifications(user.id)
            setNotifications(fresh)
          }
        )
        .subscribe()

      channelCleanup = () => { supabase.removeChannel(channel) }
    }

    init()

    return () => {
      cancelled = true
      channelCleanup?.()
    }
  }, [])

  async function markRead(id: string) {
    const now = new Date().toISOString()
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read_at: now } : n))
    await supabase.from('notifications').update({ read_at: now }).eq('id', id)
  }

  async function markAllRead() {
    const unread = notifications.filter(n => !n.read_at)
    if (!unread.length) return
    setMarkingAll(true)
    const now = new Date().toISOString()
    const ids = unread.map(n => n.id)
    setNotifications(prev => prev.map(n => ids.includes(n.id) ? { ...n, read_at: now } : n))
    await supabase.from('notifications').update({ read_at: now }).in('id', ids)
    setMarkingAll(false)
  }

  const unread = notifications.filter(n => !n.read_at)
  const displayed = filter === 'unread' ? unread : notifications

  if (loading) return <PageShell title="Notifications"><LoadingSpinner /></PageShell>

  return (
    <PageShell
      title="Notifications"
      description="Stay up to date with activity on your account"
      action={
        <Link
          href="/notifications/settings"
          className="text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors"
          style={{ borderColor: 'var(--border)', color: 'var(--foreground-muted)' }}
        >
          ⚙ Preferences
        </Link>
      }
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <FilterTab label="All" active={filter === 'all'} onClick={() => setFilter('all')} count={notifications.length} />
          <FilterTab label="Unread" active={filter === 'unread'} onClick={() => setFilter('unread')} count={unread.length} />
        </div>
        {unread.length > 0 && (
          <button
            onClick={markAllRead}
            disabled={markingAll}
            className="text-xs font-medium transition-colors disabled:opacity-40"
            style={{ color: 'var(--gold-dark)' }}
          >
            {markingAll ? 'Marking…' : 'Mark all as read'}
          </button>
        )}
      </div>

      <div
        className="rounded-xl border overflow-hidden"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div
          className="flex items-center gap-2 px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="w-[3px] h-4 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
          <h3 className="text-xs font-medium uppercase tracking-widest" style={{ color: 'var(--foreground-subtle)' }}>
            {filter === 'unread' ? 'Unread' : 'All notifications'}
          </h3>
          {displayed.length > 0 && (
            <span
              className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full"
              style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}
            >
              {displayed.length}
            </span>
          )}
        </div>

        {displayed.length === 0 ? (
          <EmptyState
            message={filter === 'unread' ? 'All caught up — no unread notifications.' : 'No notifications yet.'}
          />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
            {displayed.map(n => (
              <NotificationRow key={n.id} notification={n} onMarkRead={markRead} />
            ))}
          </div>
        )}
      </div>
    </PageShell>
  )
}