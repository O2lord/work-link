'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell } from '@/components/ui'
import { SendIcon, PlusIcon, XIcon, ExternalLinkIcon } from 'lucide-react'
import type { IntakeForm } from '@/types'

const supabase = createClient()

// ── Platform config ───────────────────────────────────────────────────────────
const PLATFORMS = ['Outlier', 'Telus', 'RWS', 'Luel', 'Handshake AI', 'Other'] as const
type Platform = (typeof PLATFORMS)[number]

const PLATFORM_SIGNUP_LINKS: Partial<Record<Platform, string>> = {
  Outlier: process.env.NEXT_PUBLIC_SIGNUP_LINK_OUTLIER ?? '',
  Telus: process.env.NEXT_PUBLIC_SIGNUP_LINK_TELUS ?? '',
  RWS: process.env.NEXT_PUBLIC_SIGNUP_LINK_RWS ?? '',
  Luel: process.env.NEXT_PUBLIC_SIGNUP_LINK_LUEL ?? '',
  'Handshake AI': process.env.NEXT_PUBLIC_SIGNUP_LINK_HANDSHAKE_AI ?? '',
}

// ── Social config ─────────────────────────────────────────────────────────────
const SOCIALS = ['Twitter', 'Telegram', 'Discord', 'WhatsApp'] as const
type SocialPlatform = (typeof SOCIALS)[number]

const SOCIAL_PLACEHOLDERS: Record<SocialPlatform, string> = {
  Twitter: '@yourhandle',
  Telegram: '@yourusername',
  Discord: 'username#0000',
  WhatsApp: '+1 234 567 8900',
}

const SOCIAL_ICONS: Record<SocialPlatform, string> = {
  Twitter: '𝕏',
  Telegram: '✈',
  Discord: '◎',
  WhatsApp: '◉',
}

interface SocialEntry {
  platform: SocialPlatform
  handle: string
}

type ProfileStatus = 'onboarding' | 'pending' | 'approved' | 'rejected'

// ── Shared styles ─────────────────────────────────────────────────────────────
const inputCls = 'w-full border rounded-lg px-3.5 py-2.5 text-sm transition-colors focus:outline-none bg-white'
const inputStyle = { borderColor: 'var(--border)', color: 'var(--foreground)' }
const inputFocusStyle = { borderColor: 'var(--gold)' }

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-[11px] font-medium uppercase tracking-widest mb-1.5"
      style={{ color: 'var(--foreground-subtle)' }}>
      {children}
    </label>
  )
}

function FieldValue({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm" style={{ color: 'var(--foreground)' }}>
      {children || <span style={{ color: 'var(--foreground-subtle)', fontStyle: 'italic' }}>Not provided</span>}
    </p>
  )
}

// ── No-account instructions block ─────────────────────────────────────────────
function NoAccountInstructions({ platform }: { platform: Platform }) {
  const link = PLATFORM_SIGNUP_LINKS[platform]

  return (
    <div className="rounded-xl border px-5 py-4 space-y-3"
      style={{ background: 'var(--surface-muted)', borderColor: 'var(--border)' }}>
      <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
        Here&apos;s how to get set up on {platform}:
      </p>
      <ol className="space-y-2">
        {[
          'Create a brand-new email address dedicated solely to this account (e.g. a fresh Gmail).',
          `Use that email to sign up on ${platform} via the link below.`,
          'Once your account is created, come back here and change your answer to "I already have an account".',
        ].map((step, i) => (
          <li key={i} className="flex gap-2.5 text-xs" style={{ color: 'var(--foreground-muted)' }}>
            <span className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold mt-0.5"
              style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
      {link ? (
        <a href={link} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80"
          style={{ background: 'var(--gold)', color: '#fff' }}>
          <ExternalLinkIcon className="size-3.5" />
          Sign up on {platform}
        </a>
      ) : (
        <p className="text-xs italic" style={{ color: 'var(--foreground-subtle)' }}>
          Signup link coming soon — contact support for the referral link.
        </p>
      )}
    </div>
  )
}

// ── Socials editor ────────────────────────────────────────────────────────────
function SocialsEditor({
  value,
  onChange,
  readOnly,
}: {
  value: SocialEntry[]
  onChange: (v: SocialEntry[]) => void
  readOnly: boolean
}) {
  const usedPlatforms = value.map(e => e.platform)
  const available = SOCIALS.filter(s => !usedPlatforms.includes(s))

  function addSocial() {
    if (!available.length) return
    onChange([...value, { platform: available[0], handle: '' }])
  }

  function updateEntry(index: number, patch: Partial<SocialEntry>) {
    onChange(value.map((e, i) => (i === index ? { ...e, ...patch } : e)))
  }

  function removeEntry(index: number) {
    onChange(value.filter((_, i) => i !== index))
  }

  if (readOnly) {
    return (
      <div className="space-y-2">
        {value.length === 0 ? (
          <p className="text-sm italic" style={{ color: 'var(--foreground-subtle)' }}>None provided</p>
        ) : (
          value.map((e, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-base">{SOCIAL_ICONS[e.platform]}</span>
              <span className="text-xs font-medium w-20" style={{ color: 'var(--foreground-subtle)' }}>{e.platform}</span>
              <span className="text-sm" style={{ color: 'var(--foreground)' }}>{e.handle}</span>
            </div>
          ))
        )}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {value.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <select
            value={entry.platform}
            onChange={e => updateEntry(i, { platform: e.target.value as SocialPlatform })}
            className="border rounded-lg px-2.5 py-2 text-sm focus:outline-none bg-white flex-shrink-0"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground)', width: '120px' }}>
            <option value={entry.platform}>{entry.platform}</option>
            {SOCIALS.filter(s => !usedPlatforms.includes(s) || s === entry.platform).map(s => (
              s !== entry.platform && <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            type="text"
            value={entry.handle}
            onChange={e => updateEntry(i, { handle: e.target.value })}
            placeholder={SOCIAL_PLACEHOLDERS[entry.platform]}
            className={inputCls + ' flex-1'}
            style={inputStyle}
            onFocus={e => Object.assign(e.target.style, inputFocusStyle)}
            onBlur={e => Object.assign(e.target.style, { borderColor: 'var(--border)' })}
          />
          <button type="button" onClick={() => removeEntry(i)}
            className="p-1.5 rounded-lg transition-colors flex-shrink-0"
            style={{ color: 'var(--foreground-subtle)' }}>
            <XIcon className="size-3.5" />
          </button>
        </div>
      ))}
      {available.length > 0 && (
        <button type="button" onClick={addSocial}
          className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors mt-1"
          style={{ color: 'var(--gold-dark)' }}>
          <PlusIcon className="size-3.5" />
          Add social
        </button>
      )}
    </div>
  )
}

// ── Submit Banner ─────────────────────────────────────────────────────────────
function SubmitBanner({
  status, canSubmit, submitting, onSubmit,
}: {
  status: ProfileStatus
  canSubmit: boolean
  submitting: boolean
  onSubmit: () => void
}) {
  if (status === 'approved') return null

  if (status === 'pending') {
    return (
      <div className="rounded-xl border px-5 py-4 flex items-center gap-4 mb-6"
        style={{ background: 'var(--gold-light)', borderColor: 'var(--gold)' }}>
        <div className="w-2 h-2 rounded-full flex-shrink-0 animate-pulse" style={{ background: 'var(--gold)' }} />
        <div className="flex-1">
          <p className="text-sm font-medium" style={{ color: 'var(--gold-dark)' }}>Account under review</p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--gold-dark)', opacity: 0.8 }}>
            Our team is reviewing your details. You&apos;ll be notified once approved.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border px-5 py-4 flex items-center gap-4 mb-6"
      style={{ background: 'var(--surface)', borderColor: canSubmit ? 'var(--gold)' : 'var(--border)' }}>
      <div className="flex-1">
        <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
          {canSubmit ? 'Ready to submit for review' : 'Complete your profile to get started'}
        </p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
          {canSubmit
            ? 'Your details look good. Submit when ready.'
            : 'Fill in your platform, account status, country, and at least one social.'}
        </p>
      </div>
      <button onClick={onSubmit} disabled={!canSubmit || submitting}
        className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all disabled:opacity-40 flex-shrink-0"
        style={{ background: canSubmit ? 'var(--gold)' : 'var(--surface-muted)', color: canSubmit ? '#fff' : 'var(--foreground-subtle)' }}>
        <SendIcon className="size-3.5" />
        {submitting ? 'Submitting…' : 'Submit for review'}
      </button>
    </div>
  )
}

// ── Login Details Section (post-approval) ─────────────────────────────────────
function LoginDetailsSection({ form, onSave }: { form: IntakeForm | null; onSave: (u: Partial<IntakeForm>) => Promise<void> }) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loginEmail, setLoginEmail] = useState(form?.login_email ?? '')
  const [loginPassword, setLoginPassword] = useState(form?.login_password ?? '')

  async function handleSave() {
    setSaving(true)
    await onSave({ login_email: loginEmail, login_password: loginPassword })
    setSaving(false)
    setEditing(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const hasCredentials = form?.login_email

  return (
    <div className="rounded-xl border overflow-hidden"
      style={{ background: 'var(--surface)', borderColor: 'var(--gold)' }}>
      <div className="px-5 py-4 flex items-center gap-3"
        style={{ background: 'var(--gold-light)', borderBottom: '1px solid var(--gold)' }}>
        <div className="w-[3px] h-9 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
        <div className="flex-1">
          <p className="text-[11px] font-medium uppercase tracking-widest mb-0.5" style={{ color: 'var(--gold-dark)' }}>
            Action required
          </p>
          <p className="text-sm font-medium" style={{ color: 'var(--gold-dark)' }}>
            {hasCredentials ? 'Login details submitted' : 'Please provide your account login details'}
          </p>
        </div>
        {hasCredentials && !editing && (
          <span className="text-xs font-medium" style={{ color: 'var(--emerald)' }}>✓ Saved</span>
        )}
      </div>

      <div className="px-5 py-5 space-y-4">
        {!editing ? (
          <>
            {hasCredentials ? (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Account email</FieldLabel>
                  <FieldValue>{form?.login_email}</FieldValue>
                </div>
                <div>
                  <FieldLabel>Password</FieldLabel>
                  <FieldValue>{'•'.repeat(10)}</FieldValue>
                </div>
              </div>
            ) : (
              <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                Your account has been approved. Please provide the login details so your worker can get started.
              </p>
            )}
            <button type="button" onClick={() => setEditing(true)}
              className="rounded-lg px-4 py-2 text-sm font-medium border transition-colors"
              style={{ borderColor: 'var(--gold)', color: 'var(--gold-dark)', background: 'transparent' }}>
              {hasCredentials ? 'Update credentials' : 'Add login details'}
            </button>
          </>
        ) : (
          <div className="space-y-4">
            <div>
              <FieldLabel>Account email</FieldLabel>
              <input type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)}
                className={inputCls} style={inputStyle} placeholder="the-dedicated@email.com"
                onFocus={e => Object.assign(e.target.style, inputFocusStyle)}
                onBlur={e => Object.assign(e.target.style, { borderColor: 'var(--border)' })} />
            </div>
            <div>
              <FieldLabel>Password</FieldLabel>
              <input type="text" value={loginPassword} onChange={e => setLoginPassword(e.target.value)}
                className={inputCls} style={inputStyle} placeholder="Account password"
                onFocus={e => Object.assign(e.target.style, inputFocusStyle)}
                onBlur={e => Object.assign(e.target.style, { borderColor: 'var(--border)' })} />
              <p className="text-xs mt-1.5" style={{ color: 'var(--foreground-subtle)' }}>
                This is stored securely and only accessible to your assigned worker and admin.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button type="button" onClick={handleSave} disabled={saving}
                className="rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
                style={{ background: 'var(--gold)', color: '#fff' }}>
                {saving ? 'Saving…' : 'Save credentials'}
              </button>
              <button type="button" onClick={() => setEditing(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium border transition-colors"
                style={{ borderColor: 'var(--border)', color: 'var(--foreground-muted)', background: 'transparent' }}>
                Cancel
              </button>
            </div>
            {saved && <p className="text-xs font-medium" style={{ color: 'var(--emerald)' }}>✓ Credentials saved</p>}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main onboarding card ──────────────────────────────────────────────────────
function OnboardingCard({
  form, onSave, profileStatus,
}: {
  form: IntakeForm | null
  onSave: (updated: Partial<IntakeForm>) => Promise<void>
  profileStatus: ProfileStatus
}) {
  const isReadOnly = profileStatus === 'pending' || profileStatus === 'approved'

  const [editing, setEditing] = useState(!form?.platform)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [platform, setPlatform] = useState<Platform | ''>(form?.platform as Platform ?? '')
  const [hasAccount, setHasAccount] = useState<boolean | null>(
    form?.has_account != null ? form.has_account : null
  )
  const [country, setCountry] = useState(form?.owner_country ?? '')
  const [socials, setSocials] = useState<SocialEntry[]>(
    (form?.socials as SocialEntry[] | null) ?? []
  )

  function handleCancel() {
    setPlatform(form?.platform as Platform ?? '')
    setHasAccount(form?.has_account != null ? form.has_account : null)
    setCountry(form?.owner_country ?? '')
    setSocials((form?.socials as SocialEntry[] | null) ?? [])
    setEditing(false)
  }

  async function handleSave() {
    setSaving(true)
    await onSave({
      platform,
      has_account: hasAccount,
      owner_country: country,
      socials: socials as unknown as IntakeForm['socials'],
    })
    setSaving(false)
    setEditing(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="rounded-xl border overflow-hidden"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
      {/* Header */}
      <div className="px-5 py-4 flex items-center justify-between"
        style={{ background: 'var(--surface-muted)', borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-3">
          <div className="w-[3px] h-9 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
          <div>
            <p className="text-[11px] font-medium uppercase tracking-widest mb-0.5"
              style={{ color: 'var(--foreground-subtle)' }}>Platform</p>
            <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
              {form?.platform ?? 'No platform selected yet'}
            </p>
          </div>
        </div>
        {!isReadOnly && !editing && (
          <button type="button" onClick={() => setEditing(true)}
            className="rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors flex items-center gap-1.5"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground-muted)', background: 'transparent' }}>
            Edit
          </button>
        )}
        {saved && (
          <span className="text-xs font-medium" style={{ color: 'var(--emerald)' }}>✓ Saved</span>
        )}
      </div>

      {/* Body */}
      <div className="px-5 py-5">
        {editing && !isReadOnly ? (
          <div className="space-y-5">
            {/* Platform */}
            <div>
              <FieldLabel>Which platform is your account on?</FieldLabel>
              <select value={platform} onChange={e => { setPlatform(e.target.value as Platform); setHasAccount(null) }}
                className={inputCls} style={inputStyle}
                onFocus={e => Object.assign(e.target.style, inputFocusStyle)}
                onBlur={e => Object.assign(e.target.style, { borderColor: 'var(--border)' })}>
                <option value="">Select platform…</option>
                {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            {/* Has account? */}
            {platform && (
              <div>
                <FieldLabel>Do you already have an account on {platform}?</FieldLabel>
                <div className="flex gap-3">
                  {[true, false].map(val => (
                    <button key={String(val)} type="button"
                      onClick={() => setHasAccount(val)}
                      className="flex-1 rounded-lg border py-2.5 text-sm font-medium transition-all"
                      style={{
                        borderColor: hasAccount === val ? 'var(--gold)' : 'var(--border)',
                        background: hasAccount === val ? 'var(--gold-light)' : 'transparent',
                        color: hasAccount === val ? 'var(--gold-dark)' : 'var(--foreground-muted)',
                      }}>
                      {val ? 'Yes, I have one' : "No, I don't"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* No account — show instructions */}
            {platform && hasAccount === false && (
              <NoAccountInstructions platform={platform as Platform} />
            )}

            {/* Only show rest of form if they have an account */}
            {platform && hasAccount === true && (
              <>
                <div>
                  <FieldLabel>Your country</FieldLabel>
                  <input type="text" value={country} onChange={e => setCountry(e.target.value)}
                    className={inputCls} style={inputStyle} placeholder="e.g. United States"
                    onFocus={e => Object.assign(e.target.style, inputFocusStyle)}
                    onBlur={e => Object.assign(e.target.style, { borderColor: 'var(--border)' })} />
                </div>

                <div>
                  <FieldLabel>How can we reach you?</FieldLabel>
                  <p className="text-xs mb-3" style={{ color: 'var(--foreground-subtle)' }}>
                    Add at least one social so admin can contact you if needed.
                  </p>
                  <SocialsEditor value={socials} onChange={setSocials} readOnly={false} />
                </div>
              </>
            )}

            <div className="flex items-center gap-3 pt-1 border-t" style={{ borderColor: 'var(--border)', paddingTop: '1rem' }}>
              <button type="button" onClick={handleSave}
                disabled={saving || !platform || hasAccount === null || (hasAccount === true && (!country || socials.length === 0))}
                className="rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-40"
                style={{ background: 'var(--gold)', color: '#fff' }}>
                {saving ? 'Saving…' : 'Save'}
              </button>
              {form?.platform && (
                <button type="button" onClick={handleCancel}
                  className="rounded-lg px-4 py-2 text-sm font-medium border transition-colors"
                  style={{ borderColor: 'var(--border)', color: 'var(--foreground-muted)', background: 'transparent' }}>
                  Cancel
                </button>
              )}
            </div>
          </div>
        ) : (
          /* View mode */
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-5">
              <div>
                <FieldLabel>Account status</FieldLabel>
                <FieldValue>
                  {form?.has_account === true ? 'Has existing account'
                    : form?.has_account === false ? 'Needs to create account'
                    : null}
                </FieldValue>
              </div>
              <div>
                <FieldLabel>Country</FieldLabel>
                <FieldValue>{form?.owner_country}</FieldValue>
              </div>
            </div>
            <div className="border-t pt-5" style={{ borderColor: 'var(--border)' }}>
              <FieldLabel>Socials</FieldLabel>
              <SocialsEditor
                value={(form?.socials as SocialEntry[] | null) ?? []}
                onChange={() => {}}
                readOnly
              />
            </div>
            {isReadOnly && (
              <div className="border-t pt-4" style={{ borderColor: 'var(--border)' }}>
                <p className="text-xs" style={{ color: 'var(--foreground-subtle)' }}>
                  Your account is under review. Contact support if you need to make changes.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function OwnerOnboardingPage() {
  const [existingForm, setExistingForm] = useState<IntakeForm | null>(null)
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>('onboarding')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)

      const [{ data: formData }, { data: profileData }] = await Promise.all([
        supabase.from('intake_forms').select('*').eq('user_id', user.id).single(),
        supabase.from('profiles').select('status').eq('id', user.id).single(),
      ])

      if (formData) setExistingForm(formData)
      if (profileData) setProfileStatus(profileData.status as ProfileStatus)
      setLoading(false)
    }
    load()
  }, [])

  async function handleSave(updated: Partial<IntakeForm>) {
    if (!userId) return
    if (!existingForm) {
      const { data, error } = await supabase
        .from('intake_forms')
        .insert({ ...updated, user_id: userId })
        .select()
        .single()
      if (!error && data) setExistingForm(data)
    } else {
      const { error } = await supabase
        .from('intake_forms')
        .update({ ...updated })
        .eq('id', existingForm.id)
      if (!error) setExistingForm(prev => prev ? { ...prev, ...updated } : prev)
    }
  }

  async function handleSubmitForReview() {
    if (!userId) return
    setSubmitting(true)
    const { error } = await supabase.from('profiles').update({ status: 'pending' }).eq('id', userId)
    if (!error) setProfileStatus('pending')
    setSubmitting(false)
  }

  const canSubmit =
    profileStatus === 'onboarding' &&
    !!(existingForm?.platform &&
      existingForm?.has_account === true &&
      existingForm?.owner_country &&
      (existingForm?.socials as SocialEntry[] | null)?.length)

  if (loading) {
    return (
      <PageShell title="My Account">
        <div className="h-32 flex items-center justify-center">
          <div className="w-5 h-5 border-2 rounded-full animate-spin"
            style={{ borderColor: 'var(--surface-slate)', borderTopColor: 'var(--gold)' }} />
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell title="My Account" description="Tell us about yourself and your platform account">
      <SubmitBanner
        status={profileStatus}
        canSubmit={canSubmit}
        submitting={submitting}
        onSubmit={handleSubmitForReview}
      />

      <div className="max-w-2xl space-y-4">
        <OnboardingCard
          form={existingForm}
          onSave={handleSave}
          profileStatus={profileStatus}
        />

        {/* Login details section — only visible after approval */}
        {profileStatus === 'approved' && (
          <LoginDetailsSection form={existingForm} onSave={handleSave} />
        )}
      </div>
    </PageShell>
  )
}