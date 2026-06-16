'use client'

// components/notifications/NotificationBell.tsx

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BellIcon } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

async function fetchUnreadCount(userId: string): Promise<number> {
  const { count } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .is('read_at', null)
  return count ?? 0
}

export function NotificationBell() {
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    let cancelled = false
    let channelCleanup: (() => void) | undefined

    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || cancelled) return

      // Initial count — setState called inside async IIFE, not effect body directly
      const initial = await fetchUnreadCount(user.id)
      if (!cancelled) setUnread(initial)

      // Realtime — setState is in a subscription callback, which is always valid
      // setUnread is stable (React guarantees useState setters never change identity)
      const channel = supabase
        .channel('notification-bell')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`,
          },
          async () => {
            const fresh = await fetchUnreadCount(user.id)
            setUnread(fresh)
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

  return (
    <Link
      href="/notifications"
      className="relative flex items-center justify-center size-8 rounded-md transition-colors hover:bg-accent text-muted-foreground"
      aria-label={unread > 0 ? `${unread} unread notifications` : 'Notifications'}
    >
      <BellIcon className="size-4" />
      {unread > 0 && (
        <span
          className="absolute -top-0.5 -right-0.5 flex items-center justify-center rounded-full text-white font-semibold leading-none"
          style={{
            background: 'var(--gold)',
            minWidth: unread > 9 ? '16px' : '14px',
            height: unread > 9 ? '16px' : '14px',
            fontSize: '9px',
            padding: '0 2px',
          }}
        >
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Link>
  )
}