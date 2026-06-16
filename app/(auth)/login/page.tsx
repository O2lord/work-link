'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', data.user.id)
      .single()

    console.log('user id:', data.user.id)
    console.log('profile:', profile)
    console.log('profile error:', profileError)

    if (!profile) {
      setError('Profile not found. Please contact support.')
      setLoading(false)
      return
    }

    if (profile.status === 'pending') { router.push('/pending'); return }
    if (profile.status === 'rejected') { router.push('/rejected'); return }

    const dashboardMap: Record<string, string> = {
      owner: '/owner/dashboard',
      worker: '/worker/dashboard',
      admin: '/admin/dashboard',
    }
    router.push(dashboardMap[profile.role] ?? '/')
  }

  const inputClass =
    'w-full bg-surface border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground placeholder-foreground-placeholder focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors'
  const labelClass = 'block text-xs font-medium text-foreground-muted mb-1.5 tracking-wide'

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Nav */}
      <nav className="w-full border-b border-border-subtle px-6 py-4 flex items-center justify-between">
        <Link
          href="/"
          className="font-bold text-[17px] tracking-[-0.5px] text-foreground no-underline"
          style={{ fontFamily: 'var(--font-syne), sans-serif' }}
        >
          Work<span className="text-gold">Link</span>
        </Link>
        <Link
          href="/"
          className="text-xs text-foreground-muted hover:text-foreground transition-colors flex items-center gap-1"
        >
          ← Back to home
        </Link>
      </nav>

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          {/* Header */}
          <div className="mb-8">
            <div
              className="inline-flex items-center gap-2 bg-gold-light text-gold-dark text-[11px] font-medium tracking-[0.08em] uppercase px-3 py-1.5 rounded-full mb-5"
              style={{ fontFamily: 'var(--font-syne), sans-serif' }}
            >
              <span className="w-1.5 h-1.5 bg-gold rounded-full" />
              Sign in
            </div>
            <h1
              className="text-2xl font-bold text-foreground tracking-tight"
              style={{ fontFamily: 'var(--font-syne), sans-serif' }}
            >
              Welcome back
            </h1>
            <p className="text-sm text-foreground-muted mt-1 font-light">Sign in to your account</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className={labelClass} htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                placeholder="Min. 8 characters"
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-foreground text-surface rounded-lg py-2.5 text-sm font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity mt-2"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-xs text-foreground-subtle mt-6">
            Don&apos;t have an account?{' '}
            <Link
              href="/signup"
              className="text-foreground font-medium hover:text-gold transition-colors"
            >
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}