import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { XIcon, CheckIcon } from 'lucide-react'
import type { SocialEntry } from '@/types'

const supabase = createClient()

// ─── Types ────────────────────────────────────────────────────────────────────
interface WorkerProfile {
  availability_hours: string
  available_from: string | null
  professional_skills: string[]
  personal_expertise: string[]
  languages: { language: string; proficiency: string }[]
  education: { degree: string; institution: string; start_year: number; end_year: number | null }[]
  certifications: { name: string; issuer: string; year: number }[]
  professional_history: { title: string; company: string; start_year: number; end_year: number | null; description: string }[]
  linkedin_url: string | null
  no_linkedin: boolean
  resume_path: string | null
  resume_filename: string | null
}

interface IntakeForm {
  platform: string | null
  has_account: boolean | null
  owner_country: string | null
  socials: SocialEntry[] | null
  login_email: string | null
  login_password: string | null
}

interface UserProfileModalProps {
  userId: string
  onClose: () => void
  onPromoted?: (userId: string) => void
}

const AVAILABILITY_LABELS: Record<string, string> = {
  '30_plus':      '30+ hours a week',
  '20_to_30':     'Between 20–30 hours a week',
  '10_to_20':     'Between 10–20 hours a week',
  'less_than_10': 'Less than 10 hours a week',
}

const SOCIAL_ICONS: Record<string, string> = {
  Twitter:  '𝕏',
  Telegram: '✈',
  Discord:  '◎',
  WhatsApp: '◉',
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function Tag({ label }: { label: string }) {
  return (
    <span className="text-xs rounded-md border px-2 py-1"
      style={{ borderColor: 'var(--border)', color: 'var(--foreground-muted)', background: 'var(--surface-muted)' }}>
      {label}
    </span>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className="w-[3px] h-4 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
      <h3 className="text-[11px] font-medium uppercase tracking-widest"
        style={{ color: 'var(--foreground-subtle)' }}>{children}</h3>
    </div>
  )
}

function FieldRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-widest mb-0.5"
        style={{ color: 'var(--foreground-subtle)' }}>{label}</p>
      <p className="text-sm" style={{ color: value ? 'var(--foreground-muted)' : 'var(--foreground-subtle)' }}>
        {value || <span style={{ fontStyle: 'italic' }}>Not provided</span>}
      </p>
    </div>
  )
}

// ─── Owner intake section ─────────────────────────────────────────────────────
function OwnerIntakeSection({ intake }: { intake: IntakeForm | null }) {
  const [showPassword, setShowPassword] = useState(false)

  if (!intake) {
    return (
      <p className="text-sm" style={{ color: 'var(--foreground-subtle)', fontStyle: 'italic' }}>
        No details submitted yet
      </p>
    )
  }

  return (
    <div className="space-y-4">
      {/* Platform + account status */}
      <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
        <div className="grid grid-cols-2 gap-px" style={{ background: 'var(--border)' }}>
          <div className="px-4 py-3" style={{ background: 'var(--surface)' }}>
            <p className="text-[10px] font-medium uppercase tracking-widest mb-1"
              style={{ color: 'var(--foreground-subtle)' }}>Platform</p>
            <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
              {intake.platform ?? <span style={{ fontStyle: 'italic', color: 'var(--foreground-subtle)' }}>Not provided</span>}
            </p>
          </div>
          <div className="px-4 py-3" style={{ background: 'var(--surface)' }}>
            <p className="text-[10px] font-medium uppercase tracking-widest mb-1"
              style={{ color: 'var(--foreground-subtle)' }}>Has account</p>
            {intake.has_account === null ? (
              <span style={{ fontStyle: 'italic', color: 'var(--foreground-subtle)', fontSize: '0.875rem' }}>Not answered</span>
            ) : (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full"
                style={intake.has_account
                  ? { background: 'var(--emerald-light)', color: 'var(--emerald)' }
                  : { background: '#fee2e2', color: '#991b1b' }}>
                {intake.has_account ? 'Yes' : 'No — needs to create one'}
              </span>
            )}
          </div>
          <div className="px-4 py-3" style={{ background: 'var(--surface)' }}>
            <p className="text-[10px] font-medium uppercase tracking-widest mb-1"
              style={{ color: 'var(--foreground-subtle)' }}>Country</p>
            <p className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
              {intake.owner_country ?? <span style={{ fontStyle: 'italic', color: 'var(--foreground-subtle)' }}>Not provided</span>}
            </p>
          </div>
        </div>
      </div>

      {/* Socials */}
      {intake.socials && intake.socials.length > 0 && (
        <div>
          <SectionTitle>Contact socials</SectionTitle>
          <div className="space-y-2">
            {intake.socials.map((s, i) => (
              <div key={i} className="flex items-center gap-3 text-sm">
                <span className="text-base w-5 text-center flex-shrink-0">{SOCIAL_ICONS[s.platform] ?? '·'}</span>
                <span className="text-xs font-medium w-20 flex-shrink-0"
                  style={{ color: 'var(--foreground-subtle)' }}>{s.platform}</span>
                <span style={{ color: 'var(--foreground-muted)' }}>{s.handle}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Login credentials — only show if submitted */}
      {intake.login_email && (
        <div>
          <SectionTitle>Login credentials</SectionTitle>
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--gold)' }}>
            <div className="grid grid-cols-2 gap-px" style={{ background: 'var(--gold)' }}>
              <div className="px-4 py-3" style={{ background: 'var(--surface)' }}>
                <p className="text-[10px] font-medium uppercase tracking-widest mb-1"
                  style={{ color: 'var(--foreground-subtle)' }}>Email</p>
                <p className="text-sm font-mono" style={{ color: 'var(--foreground-muted)' }}>
                  {intake.login_email}
                </p>
              </div>
              <div className="px-4 py-3" style={{ background: 'var(--surface)' }}>
                <p className="text-[10px] font-medium uppercase tracking-widest mb-1"
                  style={{ color: 'var(--foreground-subtle)' }}>Password</p>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-mono" style={{ color: 'var(--foreground-muted)' }}>
                    {showPassword ? intake.login_password : '••••••••••'}
                  </p>
                  <button
                    onClick={() => setShowPassword(p => !p)}
                    className="text-[11px] underline"
                    style={{ color: 'var(--foreground-subtle)' }}>
                    {showPassword ? 'hide' : 'show'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* No credentials yet but account approved */}
      {!intake.login_email && intake.has_account && (
        <div className="rounded-lg border px-4 py-3"
          style={{ borderColor: 'var(--border)', background: 'var(--surface-muted)' }}>
          <p className="text-xs" style={{ color: 'var(--foreground-subtle)' }}>
            Login credentials not submitted yet. The owner will be prompted via email after approval.
          </p>
        </div>
      )}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function UserProfileModal({
  userId,
  onClose,
  onPromoted,
}: UserProfileModalProps) {
  const [profile, setProfile]     = useState<any>(null)
  const [wp, setWp]               = useState<WorkerProfile | null>(null)
  const [intake, setIntake]       = useState<IntakeForm | null>(null)
  const [loading, setLoading]     = useState(true)
  const [promoting, setPromoting] = useState(false)
  const [promoteError, setPromoteError] = useState<string | null>(null)

  const [resumeUrl, setResumeUrl]         = useState<string | null>(null)
  const [resumeError, setResumeError]     = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const [{ data: prof }, { data: workerProf }, { data: intakeForm }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).single(),
        supabase.from('worker_profiles').select('*').eq('worker_id', userId).maybeSingle(),
        supabase.from('intake_forms').select('*').eq('user_id', userId).maybeSingle(),
      ])
      if (prof) setProfile(prof)
      if (intakeForm) setIntake(intakeForm)

      if (workerProf) {
        setWp(workerProf)

        if (workerProf.resume_path) {
          const { data: signed, error: signError } = await supabase.storage
            .from('resumes')
            .createSignedUrl(workerProf.resume_path, 60)

          if (signError) {
            setResumeError('Could not load resume')
          } else if (signed) {
            setResumeUrl(signed.signedUrl)
          }
        }
      }

      setLoading(false)
    }
    load()
  }, [userId])

  async function handlePromote() {
    setPromoting(true)
    setPromoteError(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error } = await supabase.rpc('promote_to_account_manager', {
      target_worker_id:   userId,
      promoting_admin_id: user.id,
    })
    if (error) {
      setPromoteError(error.message)
      setPromoting(false)
      return
    }
    setProfile((prev: any) => ({ ...prev, role: 'account_manager' }))
    onPromoted?.(userId)
    setPromoting(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0"
          style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
            User profile
          </h2>
          <button onClick={onClose}
            className="size-8 flex items-center justify-center rounded-md hover:bg-accent transition-colors"
            style={{ color: 'var(--foreground-subtle)' }}>
            <XIcon className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-6">
          {loading ? (
            <p className="text-sm text-center py-8" style={{ color: 'var(--foreground-subtle)' }}>
              Loading…
            </p>
          ) : !profile ? (
            <p className="text-sm text-center py-8" style={{ color: 'var(--foreground-subtle)' }}>
              Profile not found
            </p>
          ) : (
            <>
              {/* ── Identity ── */}
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full flex items-center justify-center text-lg font-semibold flex-shrink-0"
                  style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
                  {profile.full_name?.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase() ?? '?'}
                </div>
                <div>
                  <h3 className="text-base font-semibold" style={{ color: 'var(--foreground)' }}>
                    {profile.full_name}
                  </h3>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-xs capitalize px-2 py-0.5 rounded-full"
                      style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
                      {profile.role?.replace('_', ' ')}
                    </span>
                    <span className="text-xs capitalize px-2 py-0.5 rounded-full"
                      style={profile.status === 'approved'
                        ? { background: 'var(--emerald-light)', color: 'var(--emerald)' }
                        : profile.status === 'rejected'
                        ? { background: '#fee2e2', color: '#991b1b' }
                        : { background: 'var(--gold-light)', color: 'var(--gold-dark)' }
                      }>
                      {profile.status}
                    </span>
                    <span className="text-xs" style={{ color: 'var(--foreground-subtle)' }}>
                      {profile.country} · {profile.phone}
                    </span>
                  </div>
                </div>
              </div>

              {/* ── Worker profile ── */}
              {profile.role === 'worker' && wp && (
                <>
                  <div>
                    <SectionTitle>Availability</SectionTitle>
                    <FieldRow label="Hours per week"
                      value={AVAILABILITY_LABELS[wp.availability_hours] ?? wp.availability_hours} />
                    {wp.available_from && (
                      <div className="mt-3">
                        <FieldRow label="Available from"
                          value={new Date(wp.available_from).toLocaleDateString('en-US', {
                            month: 'long', day: 'numeric', year: 'numeric',
                          })} />
                      </div>
                    )}
                  </div>

                  {wp.professional_skills?.length > 0 && (
                    <div>
                      <SectionTitle>Professional skills</SectionTitle>
                      <div className="flex flex-wrap gap-1.5">
                        {wp.professional_skills.map((s, i) => <Tag key={i} label={s} />)}
                      </div>
                    </div>
                  )}

                  {wp.personal_expertise?.length > 0 && (
                    <div>
                      <SectionTitle>Personal expertise</SectionTitle>
                      <div className="flex flex-wrap gap-1.5">
                        {wp.personal_expertise.map((s, i) => <Tag key={i} label={s} />)}
                      </div>
                    </div>
                  )}

                  {wp.languages?.length > 0 && (
                    <div>
                      <SectionTitle>Languages</SectionTitle>
                      <div className="flex flex-col gap-2">
                        {wp.languages.map((lang, i) => (
                          <div key={i} className="flex items-center justify-between text-sm">
                            <span style={{ color: 'var(--foreground-muted)' }}>{lang.language}</span>
                            <span style={{ color: 'var(--foreground-subtle)' }}>{lang.proficiency}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {wp.education?.length > 0 && (
                    <div>
                      <SectionTitle>Education</SectionTitle>
                      <div className="flex flex-col gap-3">
                        {wp.education.map((edu, i) => (
                          <div key={i}>
                            <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>{edu.degree}</p>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
                              {edu.institution} · {edu.start_year}–{edu.end_year ?? 'Present'}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {wp.certifications?.length > 0 && (
                    <div>
                      <SectionTitle>Certifications</SectionTitle>
                      <div className="flex flex-col gap-2">
                        {wp.certifications.map((cert, i) => (
                          <div key={i}>
                            <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>{cert.name}</p>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
                              {cert.issuer} · {cert.year}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {wp.professional_history?.length > 0 && (
                    <div>
                      <SectionTitle>Professional history</SectionTitle>
                      <div className="flex flex-col gap-3">
                        {wp.professional_history.map((job, i) => (
                          <div key={i}>
                            <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>{job.title}</p>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
                              {job.company} · {job.start_year}–{job.end_year ?? 'Present'}
                            </p>
                            {job.description && (
                              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--foreground-subtle)' }}>
                                {job.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(wp.linkedin_url || resumeUrl || resumeError) && (
                    <div>
                      <SectionTitle>Links</SectionTitle>
                      <div className="flex items-center gap-3">
                        {wp.linkedin_url && (
                          <a href={wp.linkedin_url} target="_blank" rel="noopener noreferrer"
                            className="text-xs font-medium underline"
                            style={{ color: 'var(--foreground-muted)' }}>
                            LinkedIn
                          </a>
                        )}
                        {resumeUrl && (
                          <a href={resumeUrl} target="_blank" rel="noopener noreferrer"
                            className="text-xs font-medium underline"
                            style={{ color: 'var(--foreground-muted)' }}>
                            {wp.resume_filename ?? 'Resume'}
                          </a>
                        )}
                        {resumeError && (
                          <span className="text-xs" style={{ color: 'var(--foreground-subtle)', fontStyle: 'italic' }}>
                            {resumeError}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* ── Owner intake ── */}
              {profile.role === 'owner' && (
                <div>
                  <SectionTitle>Account details</SectionTitle>
                  <OwnerIntakeSection intake={intake} />
                </div>
              )}

              {/* Joined date */}
              <p className="text-xs" style={{ color: 'var(--foreground-subtle)' }}>
                Joined {new Date(profile.created_at).toLocaleDateString('en-US', {
                  month: 'long', day: 'numeric', year: 'numeric',
                })}
              </p>
            </>
          )}
        </div>

        {/* ── Footer ── */}
        {profile?.role === 'worker' && profile?.status === 'approved' && (
          <div className="px-6 py-4 border-t flex-shrink-0 flex items-center justify-between"
            style={{ borderColor: 'var(--border-subtle)', background: 'var(--surface-muted)' }}>
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--foreground-muted)' }}>
                Promote to account manager
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
                This worker will be able to oversee matches and disburse payments.
              </p>
            </div>
            <button onClick={handlePromote} disabled={promoting}
              className="text-sm font-medium px-5 py-2 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap ml-4"
              style={{ background: 'var(--gold)', color: '#fff' }}>
              {promoting ? 'Promoting…' : '⬆ Promote'}
            </button>
          </div>
        )}

        {profile?.role === 'account_manager' && (
          <div className="px-6 py-3 border-t flex-shrink-0 flex items-center gap-2"
            style={{ borderColor: 'var(--border-subtle)', background: 'var(--emerald-light)' }}>
            <CheckIcon className="size-4 flex-shrink-0" style={{ color: 'var(--emerald)' }} />
            <p className="text-xs font-medium" style={{ color: 'var(--emerald)' }}>
              Account manager
              {profile.promoted_at && ` · Promoted ${new Date(profile.promoted_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`}
            </p>
          </div>
        )}

        {promoteError && (
          <div className="px-6 py-3 border-t flex-shrink-0"
            style={{ borderColor: 'var(--border-subtle)', background: '#fee2e2' }}>
            <p className="text-xs" style={{ color: '#991b1b' }}>{promoteError}</p>
          </div>
        )}
      </div>
    </div>
  )
}