'use client'
import { useState, Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import type { Role } from '@/types'
import { useRoleRedirect } from '@/hooks/useRoleRedirect'

function SignupContent() {
  const router = useRouter()
  const supabase = createClient()
  const searchParams = useSearchParams()

  const roleParam = searchParams.get('role') as Role | null
  const [role, setRole] = useState<Role | null>(
    roleParam === 'owner' || roleParam === 'worker' ? roleParam : null
  )
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [country, setCountry] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [signedUp, setSignedUp] = useState(false)

  // Only fires once signedUp becomes true
  useRoleRedirect(signedUp)

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    if (!role) return

    setLoading(true)
    setError(null)

    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role, phone, country },
      },
    })

    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }

    // Trigger the role-based redirect
    setSignedUp(true)
  }

  const inputClass =
    'w-full bg-surface border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground placeholder-foreground-placeholder focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors'
  const labelClass = 'block text-xs font-medium text-foreground-muted mb-1.5 tracking-wide'

  if (!role) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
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
          <div className="w-full max-w-md">
            <div className="text-center mb-10">
              <div
                className="inline-flex items-center gap-2 bg-gold-light text-gold-dark text-[11px] font-medium tracking-[0.08em] uppercase px-3 py-1.5 rounded-full mb-5"
                style={{ fontFamily: 'var(--font-syne), sans-serif' }}
              >
                <span className="w-1.5 h-1.5 bg-gold rounded-full" />
                Create an account
              </div>
              <h1
                className="text-3xl font-bold text-foreground tracking-tight mb-2"
                style={{ fontFamily: 'var(--font-syne), sans-serif' }}
              >
                What best describes you?
              </h1>
              <p className="text-sm text-foreground-muted font-light">
                Your account will be reviewed before you can start
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={() => setRole('owner')}
                className="bg-surface border border-border-faint border-t-[3px] border-t-gold hover:shadow-md rounded-xl p-6 text-left transition-all hover:-translate-y-0.5"
              >
                <div className="text-3xl mb-3">🌍</div>
                <div
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-gold-dark mb-2"
                  style={{ fontFamily: 'var(--font-syne), sans-serif' }}
                >
                  Account Owner
                </div>
                <p className="text-xs text-foreground-muted leading-relaxed font-light">
                  I&apos;m abroad and need someone in Nigeria to work my account
                </p>
              </button>
              <button
                onClick={() => setRole('worker')}
                className="bg-surface border border-border-faint border-t-[3px] border-t-emerald hover:shadow-md rounded-xl p-6 text-left transition-all hover:-translate-y-0.5"
              >
                <div className="text-3xl mb-3">💼</div>
                <div
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-emerald mb-2"
                  style={{ fontFamily: 'var(--font-syne), sans-serif' }}
                >
                  Worker
                </div>
                <p className="text-xs text-foreground-muted leading-relaxed font-light">
                  I&apos;m in Nigeria and want to earn by managing accounts
                </p>
              </button>
            </div>

            <p className="text-center text-xs text-foreground-subtle mt-8">
              Already have an account?{' '}
              <Link
                href="/login"
                className="text-foreground font-medium hover:text-gold transition-colors"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <nav className="w-full border-b border-border-subtle px-6 py-4 flex items-center justify-between">
        <Link
          href="/"
          className="font-bold text-[17px] tracking-[-0.5px] text-foreground no-underline"
          style={{ fontFamily: 'var(--font-syne), sans-serif' }}
        >
          Work<span className="text-gold">Link</span>
        </Link>
        <button
          onClick={() => { setRole(null); router.push('/signup') }}
          className="text-xs text-foreground-muted hover:text-foreground transition-colors flex items-center gap-1"
        >
          ← Back
        </button>
      </nav>

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <div
              className={`inline-block text-[11px] font-bold uppercase tracking-[0.08em] mb-3 ${
                role === 'owner' ? 'text-gold-dark' : 'text-emerald'
              }`}
              style={{ fontFamily: 'var(--font-syne), sans-serif' }}
            >
              {role === 'owner' ? 'Account Owner' : 'Worker'}
            </div>
            <h1
              className="text-2xl font-bold text-foreground tracking-tight"
              style={{ fontFamily: 'var(--font-syne), sans-serif' }}
            >
              {role === 'owner' ? 'Owner' : 'Worker'} registration
            </h1>
            <p className="text-sm text-foreground-muted mt-1 font-light">
              Your account will be reviewed by our team
            </p>
          </div>

          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className={labelClass}>Full name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
                placeholder="John Doe"
              />
            </div>

            <div>
              <label className={labelClass}>Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className={labelClass}>Phone number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass}
                placeholder="+1 234 567 8900"
              />
            </div>

            <div>
              <label className={labelClass}>
                {role === 'owner' ? 'Country you live in' : 'State in Nigeria'}
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className={inputClass}
                placeholder={role === 'owner' ? 'United States' : 'Lagos'}
              />
            </div>

            <div>
              <label className={labelClass}>Password</label>
              <input
                type="password"
                required
                minLength={8}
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
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-xs text-foreground-subtle mt-6">
            Already have an account?{' '}
            <Link
              href="/login"
              className="text-foreground font-medium hover:text-gold transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupContent />
    </Suspense>
  )
}