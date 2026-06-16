'use client'
import { useRoleRedirect } from '@/hooks/useRoleRedirect'

export default function UnauthorizedPage() {
  useRoleRedirect()
  return (
    <div className="flex h-screen items-center justify-center">
      <p className="text-sm text-foreground-subtle">Redirecting…</p>
    </div>
  )
}