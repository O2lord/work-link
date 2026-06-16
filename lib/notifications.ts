// lib/notifications.ts
// Shared types, helpers, and Supabase queries for the notifications feature.

export type NotificationType =
  | 'log_submitted'
  | 'log_reviewed'
  | 'log_disputed'
  | 'payment_processed'
  | 'match_assigned'
  | 'profile_approved'
  | 'profile_rejected'

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  body: string
  link: string | null
  read_at: string | null
  created_at: string
}

export interface NotificationPreferences {
  user_id: string
  log_submitted: boolean
  log_reviewed: boolean
  log_disputed: boolean
  payment_processed: boolean
  match_assigned: boolean
  profile_approved: boolean
  profile_rejected: boolean
  updated_at: string
}

// ── Labels used on the settings page ────────────────────────────────────────

export const NOTIFICATION_META: Record<
  NotificationType,
  { label: string; description: string; icon: string }
> = {
  log_submitted: {
    label: 'Daily log submitted',
    description: 'When a worker submits their daily log.',
    icon: '📋',
  },
  log_reviewed: {
    label: 'Log reviewed',
    description: 'When your log is marked as reviewed by an account manager.',
    icon: '✅',
  },
  log_disputed: {
    label: 'Log disputed',
    description: 'When a log is flagged and needs your attention.',
    icon: '⚠️',
  },
  payment_processed: {
    label: 'Payment processed',
    description: 'When a payment is disbursed to your account.',
    icon: '💸',
  },
  match_assigned: {
    label: 'Match assigned',
    description: 'When you are matched with a new account or worker.',
    icon: '🤝',
  },
  profile_approved: {
    label: 'Profile approved',
    description: 'When your profile is approved by the team.',
    icon: '🎉',
  },
  profile_rejected: {
    label: 'Profile not approved',
    description: 'When your profile is not approved.',
    icon: '❌',
  },
}

// ── Time formatting ──────────────────────────────────────────────────────────

export function timeAgo(dateStr: string): string {
  const now = Date.now()
  const then = new Date(dateStr).getTime()
  const diff = Math.floor((now - then) / 1000)

  if (diff < 60)   return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric',
  })
}