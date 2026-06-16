'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { Role } from '@/types'

// ─── Status Badge ────────────────────────────────────────────────────────────

const statusColors: Record<string, string> = {
  pending:      'bg-amber-100 text-amber-800',
  approved:     'bg-green-100 text-green-800',
  rejected:     'bg-red-100 text-red-800',
  suspended:    'bg-gray-100 text-gray-600',
  active:       'bg-green-100 text-green-800',
  paused:       'bg-amber-100 text-amber-800',
  terminated:   'bg-red-100 text-red-800',
  submitted:    'bg-blue-100 text-blue-800',
  reviewed:     'bg-green-100 text-green-800',
  disputed:     'bg-red-100 text-red-800',
  completed:    'bg-green-100 text-green-800',
  failed:       'bg-red-100 text-red-800',
  processing:   'bg-amber-100 text-amber-800',
  open:         'bg-blue-100 text-blue-800',
  under_review: 'bg-amber-100 text-amber-800',
  resolved:     'bg-green-100 text-green-800',
  dismissed:    'bg-gray-100 text-gray-600',
}

export function StatusBadge({ status }: { status: string }) {
  const cls = statusColors[status] ?? 'bg-gray-100 text-gray-600'
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${cls}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

// ─── Nav config per role ─────────────────────────────────────────────────────

const navItems: Record<Role, { href: string; label: string; icon: string }[]> = {
  owner: [
    { href: '/owner/dashboard',   label: 'Dashboard',   icon: '⬛' },
    { href: '/owner/onboarding',  label: 'My Account',  icon: '📋' },
    { href: '/owner/payments',    label: 'Payments',    icon: '💰' },
  ],
  worker: [
    { href: '/worker/dashboard',  label: 'Dashboard',   icon: '⬛' },
    { href: '/worker/onboarding', label: 'My Profile',  icon: '👤' },
    { href: '/worker/logs',       label: 'My Logs',     icon: '📝' },
  ],
  admin: [
    { href: '/admin/dashboard',   label: 'Dashboard',   icon: '⬛' },
    { href: '/admin/users',       label: 'Users',       icon: '👥' },
    { href: '/admin/matches',     label: 'Matches',     icon: '🔗' },
    { href: '/admin/logs',        label: 'Logs',        icon: '📝' },
    { href: '/admin/payments',    label: 'Payments',    icon: '💰' },
  ],
  account_manager: [
    { href: '/account_manager/dashboard', label: 'Dashboard', icon: '⬛' },
    { href: '/account_manager/matches',     label: 'Users',     icon: '👥' },
    { href: '/account_manager/payments',        label: 'Payments',      icon: '💰' },
  ],
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

export function Sidebar({
  role,
  userName,
  activePath,
}: {
  role: Role
  userName: string
  activePath: string
}) {
  const router = useRouter()
  const supabase = createClient()

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const items = navItems[role]

  return (
    <aside className="w-60 shrink-0 bg-zinc-950 text-white flex flex-col h-screen sticky top-0">
      {/* Brand */}
      <div className="px-6 py-6 border-b border-zinc-800">
        <p className="text-xs uppercase tracking-widest text-zinc-500 mb-1">Platform</p>
        <h1 className="text-lg font-semibold tracking-tight">WorkLink</h1>
      </div>

      {/* User info */}
      <div className="px-6 py-4 border-b border-zinc-800">
        <p className="text-xs text-zinc-500 mb-0.5 capitalize">{role}</p>
        <p className="text-sm font-medium truncate">{userName}</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {items.map((item) => {
          const isActive = activePath === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-zinc-800 text-white font-medium'
                  : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Sign out */}
      <div className="px-3 py-4 border-t border-zinc-800">
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-zinc-400 hover:bg-zinc-900 hover:text-white transition-colors"
        >
          <span>↩</span>
          Sign out
        </button>
      </div>
    </aside>
  )
}

// ─── Page Shell ───────────────────────────────────────────────────────────────

export function PageShell({
  title,
  description,
  action,
  children,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex-1 min-h-screen bg-zinc-50">
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-zinc-500">{description}</p>
            )}
          </div>
          {action && <div>{action}</div>}
        </div>
        {children}
      </div>
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

export function StatCard({
  label,
  value,
  sub,
}: {
  label: string
  value: string | number
  sub?: string
}) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 px-5 py-4">
      <p className="text-xs text-zinc-500 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-2xl font-semibold text-zinc-900">{value}</p>
      {sub && <p className="text-xs text-zinc-400 mt-0.5">{sub}</p>}
    </div>
  )
}

// ─── Empty State ──────────────────────────────────────────────────────────────

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-4xl mb-3">📭</div>
      <p className="text-sm text-zinc-500">{message}</p>
    </div>
  )
}

// ─── Loading Spinner ──────────────────────────────────────────────────────────

export function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="w-6 h-6 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin" />
    </div>
  )
}

