'use client'

import * as React from 'react'
import Image from 'next/image'
import {
  PencilIcon,
  PlusIcon,
  CheckIcon,
  XIcon,
  SquareArrowOutUpRightIcon,
  ClockIcon,
  InfoIcon,
  CameraIcon,
  FileTextIcon,
  UploadIcon,
  SendIcon,
  SearchIcon,
} from 'lucide-react'
import { createBrowserClient } from '@supabase/ssr'

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// ─── Types ────────────────────────────────────────────────────────────────────
interface Language {
  language: string
  proficiency: 'Basic' | 'Conversational' | 'Proficient' | 'Fluent' | 'Native'
}

interface Education {
  degree: string
  institution: string
  start_year: number
  end_year: number | null
}

interface Certification {
  name: string
  issuer: string
  year: number
}

interface WorkHistory {
  title: string
  company: string
  start_year: number
  end_year: number | null
  description: string
}

interface Award {
  title: string
  publisher: string
  year: number
}

interface WorkerProfile {
  worker_id: string
  availability_hours: '30_plus' | '20_to_30' | '10_to_20' | 'less_than_10'
  available_from: string | null
  professional_skills: string[]
  personal_expertise: string[]
  languages: Language[]
  education: Education[]
  certifications: Certification[]
  professional_history: WorkHistory[]
  awards: Award[]
  linkedin_url: string | null
  no_linkedin: boolean
  resume_path: string | null
  resume_filename: string | null
}

interface Profile {
  id: string
  full_name: string
  phone: string | null
  location: string | null
  avatar_url: string | null
  bio: string | null
  status: 'onboarding' | 'pending' | 'approved' | 'rejected'
}

interface UserMetadata {
  full_name?: string
  phone?: string
  country?: string
}

interface CompletionItem {
  label: string
  done: boolean
  required: boolean
  onClick?: () => void
}

// ─── Constants ────────────────────────────────────────────────────────────────
const AVAILABILITY_LABELS: Record<WorkerProfile['availability_hours'], string> = {
  '30_plus':      '30+ hours a week',
  '20_to_30':     'Between 20 – 30 hours a week',
  '10_to_20':     'Between 10 – 20 hours a week',
  'less_than_10': 'Less than 10 hours a week',
}

const AVAILABILITY_OPTIONS: { value: WorkerProfile['availability_hours']; label: string }[] = [
  { value: '30_plus',      label: '30+ hours a week' },
  { value: '20_to_30',     label: 'Between 20 – 30 hours a week' },
  { value: '10_to_20',     label: 'Between 10 – 20 hours a week' },
  { value: 'less_than_10', label: 'Less than 10 hours a week' },
]

const PROFICIENCY_OPTIONS = ['Basic', 'Conversational', 'Proficient', 'Fluent', 'Native'] as const

const DEGREE_OPTIONS = ['High School', 'Associate', 'Bachelor\'s', 'Master\'s', 'MBA', 'PhD', 'MD', 'JD', 'Other']

const LANGUAGE_OPTIONS = [
  'English', 'Spanish', 'French', 'German', 'Portuguese', 'Mandarin', 'Arabic',
  'Hindi', 'Japanese', 'Korean', 'Italian', 'Russian', 'Dutch', 'Turkish',
  'Polish', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Igbo', 'Yoruba', 'Hausa',
  'Swahili', 'Amharic', 'Zulu', 'Afrikaans', 'Other',
]

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: 60 }, (_, i) => CURRENT_YEAR - i)

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

// Sample skill suggestions — in production, fetch from DB
const SKILL_SUGGESTIONS = [
  'Acoustic Guitar', 'Adaptability Checking', 'Adventure Travel',
  'Agentic Annotate Metadata', 'Agentic Validate or provide sources/research/citations',
  'Assessments', 'Academic Writing', 'Business Analysis', 'Communication',
  'Content Writing', 'Data Analysis', 'Evaluation Tasks', 'Evaluations Label Errors',
  'Leadership', 'Project Management', 'Research', 'Sales', 'Teaching', 'UX Design',
]

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(dateStr: string | null) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

// ─── Shared Modal Shell ───────────────────────────────────────────────────────
function ModalShell({
  title, subtitle, onClose, children, footer,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: React.ReactNode
  footer: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-background rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div>
            <h2 className="text-xl font-bold">{title}</h2>
            {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground ml-4 mt-0.5">
            <XIcon className="size-5" />
          </button>
        </div>
        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 pb-2">{children}</div>
        {/* Footer */}
        <div className="px-6 py-4 border-t flex items-center justify-between gap-3">
          {footer}
        </div>
      </div>
    </div>
  )
}

function ModalFooter({
  onClose, onSave, onSaveAndMore, saving,
}: {
  onClose: () => void
  onSave: () => void
  onSaveAndMore?: () => void
  saving?: boolean
}) {
  return (
    <>
      <button onClick={onClose}
        className="px-5 py-2 rounded-lg border border-border text-sm font-medium hover:bg-accent transition-colors">
        Cancel
      </button>
      <div className="flex items-center gap-2 ml-auto">
        <button onClick={onSave} disabled={saving}
          className="px-5 py-2 rounded-lg border border-border text-sm font-medium hover:bg-accent transition-colors disabled:opacity-40">
          {saving ? 'Saving…' : 'Save'}
        </button>
        {onSaveAndMore && (
          <button onClick={onSaveAndMore} disabled={saving}
            className="px-5 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40"
            style={{ background: '#7f1d1d' }}>
            {saving ? 'Saving…' : 'Save and add more'}
          </button>
        )}
      </div>
    </>
  )
}

function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-1.5">
        {required && <span className="mr-1">*</span>}{label}
      </label>
      {children}
    </div>
  )
}

function SelectInput({ value, onChange, children, placeholder }: {
  value: string | number
  onChange: (v: string) => void
  children: React.ReactNode
  placeholder?: string
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full border border-input rounded-lg px-3 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring appearance-none"
    >
      <option value="">{placeholder ?? 'Select'}</option>
      {children}
    </select>
  )
}

function TextInput({ value, onChange, placeholder }: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full border border-input rounded-lg px-3 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
    />
  )
}

// ─── Basic Info Modal (name, phone, location confirm/edit) ───────────────────
function BasicInfoModal({
  initialName,
  initialPhone,
  initialLocation,
  locationLabel,
  prefilledFromSignup,
  onClose,
  onSave,
}: {
  initialName: string
  initialPhone: string
  initialLocation: string
  locationLabel: string
  prefilledFromSignup: boolean
  onClose: () => void
  onSave: (data: { full_name: string; phone: string; location: string }) => Promise<void>
}) {
  const [fullName, setFullName] = React.useState(initialName)
  const [phone, setPhone] = React.useState(initialPhone)
  const [location, setLocation] = React.useState(initialLocation)
  const [saving, setSaving] = React.useState(false)

  function validate() { return fullName.trim() && phone.trim() && location.trim() }

  async function handleSave() {
    if (!validate()) return
    setSaving(true)
    await onSave({ full_name: fullName.trim(), phone: phone.trim(), location: location.trim() })
    setSaving(false)
    onClose()
  }

  return (
    <ModalShell
      title="Confirm your details"
      subtitle={
        prefilledFromSignup
          ? "We've pre-filled this from what you entered at signup — review and edit if needed."
          : undefined
      }
      onClose={onClose}
      footer={<ModalFooter onClose={onClose} onSave={handleSave} saving={saving} />}
    >
      <div className="flex flex-col gap-4 py-4">
        <FormField label="Full name" required>
          <TextInput value={fullName} onChange={setFullName} placeholder="John Doe" />
        </FormField>
        <FormField label="Phone number" required>
          <TextInput value={phone} onChange={setPhone} placeholder="+234 800 000 0000" />
        </FormField>
        <FormField label={locationLabel} required>
          <TextInput value={location} onChange={setLocation} placeholder="Lagos" />
        </FormField>
      </div>
    </ModalShell>
  )
}

// ─── Language Modal ───────────────────────────────────────────────────────────
function LanguageModal({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: (lang: Language) => void
}) {
  const [language, setLanguage] = React.useState('')
  const [proficiency, setProficiency] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  function validate() { return language && proficiency }

  async function save(andMore: boolean) {
    if (!validate()) return
    setSaving(true)
    const entry: Language = { language, proficiency: proficiency as Language['proficiency'] }
    onSaved(entry)
    if (andMore) {
      setLanguage('')
      setProficiency('')
      setSaving(false)
    } else {
      onClose()
    }
  }

  return (
    <ModalShell title="Add language" onClose={onClose}
      footer={<ModalFooter onClose={onClose} onSave={() => save(false)} onSaveAndMore={() => save(true)} saving={saving} />}
    >
      <div className="grid grid-cols-2 gap-4 py-4">
        <FormField label="Language" required>
          <SelectInput value={language} onChange={setLanguage} placeholder="Select a language">
            {LANGUAGE_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
          </SelectInput>
        </FormField>
        <FormField label="Region" required={false}>
          <SelectInput value="" onChange={() => {}} placeholder="Select a region">
            <option value="general">General</option>
          </SelectInput>
        </FormField>
        <div className="col-span-2">
          <FormField label="Fluency" required>
            <SelectInput value={proficiency} onChange={setProficiency} placeholder="Select">
              {PROFICIENCY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
            </SelectInput>
          </FormField>
        </div>
      </div>
    </ModalShell>
  )
}

// ─── Education Modal ──────────────────────────────────────────────────────────
function EducationModal({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: (edu: Education) => void
}) {
  const [discipline, setDiscipline] = React.useState('')
  const [institution, setInstitution] = React.useState('')
  const [degree, setDegree] = React.useState('')
  const [startYear, setStartYear] = React.useState('')
  const [endYear, setEndYear] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  function validate() { return discipline && institution && degree && startYear && endYear }

  async function save(andMore: boolean) {
    if (!validate()) return
    setSaving(true)
    const entry: Education = {
      degree: `${degree} in ${discipline}`,
      institution,
      start_year: parseInt(startYear),
      end_year: endYear ? parseInt(endYear) : null,
    }
    onSaved(entry)
    if (andMore) {
      setDiscipline(''); setInstitution(''); setDegree(''); setStartYear(''); setEndYear(''); setDescription('')
      setSaving(false)
    } else {
      onClose()
    }
  }

  return (
    <ModalShell title="Add education" onClose={onClose}
      footer={<ModalFooter onClose={onClose} onSave={() => save(false)} onSaveAndMore={() => save(true)} saving={saving} />}
    >
      <div className="flex flex-col gap-4 py-4">
        <FormField label="Discipline" required>
          <TextInput value={discipline} onChange={setDiscipline} placeholder="e.g. Computer Science" />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="School" required>
            <TextInput value={institution} onChange={setInstitution} placeholder="e.g. University of Lagos" />
          </FormField>
          <FormField label="Degree" required>
            <SelectInput value={degree} onChange={setDegree} placeholder="Select">
              {DEGREE_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
            </SelectInput>
          </FormField>
          <FormField label="Start year" required>
            <SelectInput value={startYear} onChange={setStartYear} placeholder="Select">
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </SelectInput>
          </FormField>
          <FormField label="End or expected graduation year" required>
            <SelectInput value={endYear} onChange={setEndYear} placeholder="Select">
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </SelectInput>
          </FormField>
        </div>
        <FormField label="Tell us more about your degree to help match you with opportunities (optional)">
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Enter a brief description"
            rows={3}
            className="w-full border border-input rounded-lg px-3 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          />
        </FormField>
      </div>
    </ModalShell>
  )
}

// ─── Certification Modal ──────────────────────────────────────────────────────
function CertificationModal({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: (cert: Certification) => void
}) {
  const [name, setName] = React.useState('')
  const [issuer, setIssuer] = React.useState('')
  const [issueMonth, setIssueMonth] = React.useState('')
  const [issueYear, setIssueYear] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  function validate() { return name && issuer && issueYear }

  async function save(andMore: boolean) {
    if (!validate()) return
    setSaving(true)
    const entry: Certification = { name, issuer, year: parseInt(issueYear) }
    onSaved(entry)
    if (andMore) {
      setName(''); setIssuer(''); setIssueMonth(''); setIssueYear('')
      setSaving(false)
    } else {
      onClose()
    }
  }

  return (
    <ModalShell title="Add certificate or license" onClose={onClose}
      footer={<ModalFooter onClose={onClose} onSave={() => save(false)} onSaveAndMore={() => save(true)} saving={saving} />}
    >
      <div className="flex flex-col gap-4 py-4">
        <FormField label="Name" required>
          <TextInput value={name} onChange={setName} placeholder="e.g. AWS Solutions Architect" />
        </FormField>
        <FormField label="Issuing Organization" required>
          <TextInput value={issuer} onChange={setIssuer} placeholder="e.g. Amazon Web Services" />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Issue Month" required>
            <SelectInput value={issueMonth} onChange={setIssueMonth} placeholder="Select">
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </SelectInput>
          </FormField>
          <FormField label="Issue year" required>
            <SelectInput value={issueYear} onChange={setIssueYear} placeholder="Select">
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </SelectInput>
          </FormField>
          <FormField label="Expiration Month">
            <SelectInput value="" onChange={() => {}} placeholder="No Expiration">
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </SelectInput>
          </FormField>
          <FormField label="Expiration year">
            <SelectInput value="" onChange={() => {}} placeholder="No Expiration">
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </SelectInput>
          </FormField>
          <FormField label="Credential ID (if applicable)">
            <TextInput value="" onChange={() => {}} />
          </FormField>
          <FormField label="Credential URL (if applicable)">
            <TextInput value="" onChange={() => {}} />
          </FormField>
        </div>
      </div>
    </ModalShell>
  )
}

// ─── Award Modal ──────────────────────────────────────────────────────────────
function AwardModal({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: (award: Award) => void
}) {
  const [type, setType] = React.useState<'Award' | 'Publication'>('Award')
  const [name, setName] = React.useState('')
  const [publisher, setPublisher] = React.useState('')
  const [year, setYear] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  function validate() { return name && publisher && year }

  async function save(andMore: boolean) {
    if (!validate()) return
    setSaving(true)
    const entry: Award = { title: name, publisher, year: parseInt(year) }
    onSaved(entry)
    if (andMore) {
      setName(''); setPublisher(''); setYear('')
      setSaving(false)
    } else {
      onClose()
    }
  }

  return (
    <ModalShell title="Add awards and publications"
      subtitle="Add a new award or publication to your profile."
      onClose={onClose}
      footer={<ModalFooter onClose={onClose} onSave={() => save(false)} onSaveAndMore={() => save(true)} saving={saving} />}
    >
      <div className="flex flex-col gap-4 py-4">
        <div>
          <p className="text-sm font-semibold mb-2">What are you adding?</p>
          {(['Award', 'Publication'] as const).map(t => (
            <label key={t} className="flex items-center gap-2 cursor-pointer text-sm mb-1.5">
              <input type="radio" checked={type === t} onChange={() => setType(t)} className="size-4" />
              {t}
            </label>
          ))}
        </div>
        <FormField label="Name" required>
          <TextInput value={name} onChange={setName} />
        </FormField>
        <FormField label="Issuing or publishing organization" required>
          <TextInput value={publisher} onChange={setPublisher} />
        </FormField>
        <FormField label="Year awarded or published" required>
          <SelectInput value={year} onChange={setYear} placeholder="Select">
            {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
          </SelectInput>
        </FormField>
      </div>
    </ModalShell>
  )
}

// ─── Work History Modal ───────────────────────────────────────────────────────
function WorkHistoryModal({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: (job: WorkHistory) => void
}) {
  const [title, setTitle] = React.useState('')
  const [company, setCompany] = React.useState('')
  const [current, setCurrent] = React.useState(false)
  const [startYear, setStartYear] = React.useState('')
  const [endYear, setEndYear] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  function validate() { return title && company && startYear }

  async function save(andMore: boolean) {
    if (!validate()) return
    setSaving(true)
    const entry: WorkHistory = {
      title,
      company,
      start_year: parseInt(startYear),
      end_year: current || !endYear ? null : parseInt(endYear),
      description,
    }
    onSaved(entry)
    if (andMore) {
      setTitle(''); setCompany(''); setCurrent(false); setStartYear(''); setEndYear(''); setDescription('')
      setSaving(false)
    } else {
      onClose()
    }
  }

  return (
    <ModalShell title="Add your professional history"
      subtitle="List your job titles and include a brief description of your role and areas of expertise"
      onClose={onClose}
      footer={<ModalFooter onClose={onClose} onSave={() => save(false)} onSaveAndMore={() => save(true)} saving={saving} />}
    >
      <div className="flex flex-col gap-4 py-4">
        <FormField label="Job title" required>
          <TextInput value={title} onChange={setTitle} placeholder="e.g. Software Engineer" />
        </FormField>
        <FormField label="Organization name" required>
          <TextInput value={company} onChange={setCompany} placeholder="e.g. Google" />
        </FormField>
        <label className="flex items-center gap-2 cursor-pointer text-sm">
          <input type="checkbox" checked={current} onChange={e => setCurrent(e.target.checked)}
            className="size-4 rounded border-input" />
          I&apos;m currently working this role
        </label>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Start date" required>
            <SelectInput value={startYear} onChange={setStartYear} placeholder="Select year">
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </SelectInput>
          </FormField>
          {!current && (
            <FormField label="End date">
              <SelectInput value={endYear} onChange={setEndYear} placeholder="Select year">
                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </SelectInput>
            </FormField>
          )}
        </div>
        <FormField label="Tell us more about your experience to help us match you with the right opportunities (optional)">
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Enter a brief description"
            rows={3}
            className="w-full border border-input rounded-lg px-3 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          />
        </FormField>
      </div>
    </ModalShell>
  )
}

// ─── Skill Input with autocomplete ───────────────────────────────────────────
function SkillInput({
  suggestions,
  onAdd,
  onClose,
  placeholder,
  maxLength,
}: {
  suggestions: string[]
  onAdd: (skill: string) => void
  onClose: () => void
  placeholder?: string
  maxLength?: number
}) {
  const [query, setQuery] = React.useState('')
  const filtered = query
    ? suggestions.filter(s => s.toLowerCase().includes(query.toLowerCase()))
    : suggestions.slice(0, 8)

  function handleAdd() {
    const val = query.trim()
    if (!val) return
    onAdd(val)
    setQuery('')
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2 border border-input rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-ring">
        <SearchIcon className="size-4 text-muted-foreground flex-shrink-0" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAdd() } }}
          placeholder={placeholder ?? 'Skill name'}
          maxLength={maxLength}
          className="flex-1 text-sm bg-transparent focus:outline-none"
          autoFocus
        />
        {maxLength && (
          <span className="text-xs text-muted-foreground flex-shrink-0">{query.length}/{maxLength} characters</span>
        )}
        <button
          onClick={handleAdd}
          className="px-3 py-1 rounded-md text-sm font-medium text-white flex-shrink-0"
          style={{ background: '#9f6464' }}>
          Add
        </button>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground flex-shrink-0">
          <XIcon className="size-4" />
        </button>
      </div>
      {filtered.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-border rounded-lg shadow-lg z-10 max-h-48 overflow-y-auto">
          {filtered.map(s => (
            <button key={s} onClick={() => { onAdd(s); setQuery('') }}
              className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted transition-colors">
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Submit Banner ────────────────────────────────────────────────────────────
function SubmitBanner({ status, canSubmit, submitting, onSubmit }: {
  status: Profile['status']
  canSubmit: boolean
  submitting: boolean
  onSubmit: () => void
}) {
  if (status === 'approved') return null
  if (status === 'pending') {
    return (
      <div className="rounded-xl border px-5 py-4 flex items-center gap-4"
        style={{ background: 'var(--gold-light)', borderColor: 'var(--gold)' }}>
        <div className="w-2 h-2 rounded-full flex-shrink-0 animate-pulse" style={{ background: 'var(--gold)' }} />
        <div className="flex-1">
          <p className="text-sm font-medium" style={{ color: 'var(--gold-dark)' }}>Profile under review</p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--gold-dark)', opacity: 0.8 }}>
            Our team is reviewing your profile. You&apos;ll be notified once approved.
          </p>
        </div>
      </div>
    )
  }
  return (
    <div className="rounded-xl border px-5 py-4 flex items-center gap-4"
      style={{ background: 'var(--surface)', borderColor: canSubmit ? 'var(--gold)' : 'var(--border)' }}>
      <div className="flex-1">
        <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
          {canSubmit ? 'Ready to submit for review' : 'Complete your profile to get matched'}
        </p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
          {canSubmit
            ? 'Fill in any remaining sections, then submit when ready.'
            : 'Add your name, phone, location, availability, and resume or LinkedIn to continue.'}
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

// ─── Completion Checklist ─────────────────────────────────────────────────────
function ProfileCompletion({ items, onDismiss }: { items: CompletionItem[]; onDismiss: () => void }) {
  const done = items.filter(i => i.done).length
  const total = items.length
  const allDone = done === total
  return (
    <div className="rounded-xl border flex flex-col"
      style={{ borderColor: allDone ? 'var(--emerald)' : 'var(--border)', background: allDone ? 'var(--emerald-light)' : 'var(--surface)' }}>
      <div className="px-6 pt-6">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-base font-semibold" style={{ color: 'var(--foreground)' }}>
            {allDone ? 'Profile complete!' : 'Profile checklist'}
          </h2>
          <span className="text-xs font-medium" style={{ color: 'var(--foreground-subtle)' }}>{done}/{total}</span>
        </div>
        <div className="h-1 rounded-full mt-2 mb-1" style={{ background: 'var(--border)' }}>
          <div className="h-1 rounded-full transition-all"
            style={{ width: `${(done / total) * 100}%`, background: allDone ? 'var(--emerald)' : 'var(--gold)' }} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5 p-6 pt-4">
        {items.map((item) => {
          const clickable = !item.done && !!item.onClick
          return (
            <div
              key={item.label}
              onClick={clickable ? item.onClick : undefined}
              role={clickable ? 'button' : undefined}
              tabIndex={clickable ? 0 : undefined}
              onKeyDown={clickable ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.onClick?.() } } : undefined}
              className={`flex items-center gap-2.5 text-left w-full ${clickable ? 'cursor-pointer group' : ''}`}
            >
              <div className="size-5 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: item.done ? 'var(--emerald)' : 'var(--surface-muted)', border: item.done ? 'none' : '1px solid var(--border)' }}>
                {item.done && <CheckIcon className="size-3 text-white" />}
              </div>
              <p className={`text-sm flex-1 ${clickable ? 'group-hover:underline' : ''}`}
                style={{ color: item.done ? 'var(--foreground-subtle)' : 'var(--foreground)', textDecoration: item.done ? 'line-through' : 'none' }}>
                {item.label}
                {item.required && !item.done && (
                  <span className="ml-1.5 text-[10px] font-medium px-1.5 py-0.5 rounded"
                    style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>required</span>
                )}
              </p>
              {clickable && (
                <PencilIcon className="size-3.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--foreground-subtle)' }} />
              )}
            </div>
          )
        })}
        {allDone && (
          <button onClick={onDismiss}
            className="mt-3 self-start text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors"
            style={{ borderColor: 'var(--emerald)', color: 'var(--emerald)', background: 'transparent' }}>
            Dismiss
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Resume Section ───────────────────────────────────────────────────────────
function ResumeSection({ resumePath, resumeFilename, onUploaded }: {
  resumePath: string | null
  resumeFilename: string | null
  onUploaded: (path: string, filename: string) => void
}) {
  const [uploading, setUploading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [signedUrl, setSignedUrl] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!resumePath) return
    supabase.storage.from('resumes').createSignedUrl(resumePath, 60 * 60)
      .then(({ data }) => setSignedUrl(data?.signedUrl ?? null))
  }, [resumePath])

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true); setError(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setUploading(false); return }
    const ext = file.name.split('.').pop()
    const path = `${user.id}/resume.${ext}`
    const { error: uploadError } = await supabase.storage.from('resumes').upload(path, file, { upsert: true })
    if (uploadError) { setError(uploadError.message); setUploading(false); return }
    await supabase.from('worker_profiles').update({ resume_path: path, resume_filename: file.name }).eq('worker_id', user.id)
    onUploaded(path, file.name)
    setUploading(false)
  }

  return (
    <div className="rounded-lg border border-border bg-white dark:bg-card p-6">
      <h2 className="text-lg font-semibold mb-1">Resume / CV</h2>
      <p className="text-sm text-muted-foreground mb-5">Upload your most recent CV. PDF, DOC, or DOCX — max 10MB.</p>
      {signedUrl ? (
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 flex-1 rounded-lg border px-4 py-3"
            style={{ borderColor: 'var(--emerald)', background: 'var(--emerald-light)' }}>
            <FileTextIcon className="size-4 flex-shrink-0" style={{ color: 'var(--emerald)' }} />
            <a href={signedUrl} target="_blank" rel="noopener noreferrer"
              className="text-sm font-medium hover:underline truncate" style={{ color: 'var(--emerald)' }}>
              {resumeFilename ?? 'resume'}
            </a>
            <SquareArrowOutUpRightIcon className="size-3.5 flex-shrink-0" style={{ color: 'var(--emerald)' }} />
          </div>
          <label className="cursor-pointer text-xs font-medium px-3 py-2 rounded-lg border transition-colors hover:bg-accent"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground-subtle)' }}>
            Replace
            <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleFile} disabled={uploading} />
          </label>
        </div>
      ) : (
        <label className="flex flex-col items-center justify-center border-2 border-dashed rounded-xl py-10 cursor-pointer transition-colors hover:border-gold"
          style={{ borderColor: 'var(--border)', background: 'var(--surface-muted)' }}>
          <UploadIcon className="size-6 mb-3" style={{ color: 'var(--foreground-subtle)' }} />
          <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
            {uploading ? 'Uploading…' : 'Click to upload resume'}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--foreground-subtle)' }}>PDF, DOC, DOCX · max 10MB</p>
          <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleFile} disabled={uploading} />
        </label>
      )}
      {error && <p className="text-xs mt-3 rounded-lg px-3 py-2" style={{ color: '#991b1b', background: '#fef2f2' }}>{error}</p>}
    </div>
  )
}

// ─── Availability Modal ───────────────────────────────────────────────────────
function AvailabilityModal({ current, currentDate, onClose, onSave }: {
  current: WorkerProfile['availability_hours']
  currentDate: string | null
  onClose: () => void
  onSave: (hours: WorkerProfile['availability_hours'], date: string) => void
}) {
  const [hours, setHours] = React.useState(current)
  const [date, setDate] = React.useState(currentDate ?? '')
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-background rounded-xl shadow-xl w-full max-w-lg mx-4 p-8 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
          <XIcon className="size-5" />
        </button>
        <h2 className="text-2xl font-bold mb-1">Edit your availability</h2>
        <p className="text-sm text-muted-foreground mb-6">This helps us match you with opportunities that fit your schedule.</p>
        <p className="font-semibold mb-3">When can you start?</p>
        <div className="flex items-center gap-3 mb-6">
          <span className="text-sm text-muted-foreground whitespace-nowrap">I can start on</span>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="border border-input rounded-md px-3 py-2 text-sm bg-transparent flex-1 focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <p className="font-semibold mb-3">How many hours can you commit each week?</p>
        <div className="flex flex-col gap-3">
          {AVAILABILITY_OPTIONS.map(opt => (
            <label key={opt.value} className="flex items-center gap-3 cursor-pointer">
              <input type="radio" name="hours" value={opt.value} checked={hours === opt.value}
                onChange={() => setHours(opt.value)} className="size-4 accent-foreground" />
              <span className="text-sm">{opt.label}</span>
            </label>
          ))}
        </div>
        <div className="flex items-center justify-between mt-8">
          <button onClick={onClose} className="px-5 py-2 rounded-lg border border-border text-sm font-medium hover:bg-accent transition-colors">Cancel</button>
          <button onClick={() => onSave(hours, date)} className="px-6 py-2 rounded-lg bg-foreground text-background text-sm font-medium hover:opacity-90 transition-opacity">Update</button>
        </div>
      </div>
    </div>
  )
}

function ProfileError({ message }: { message: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <div className="rounded-full bg-amber-50 border border-amber-200 p-4"><InfoIcon className="size-6 text-amber-500" /></div>
      <p className="text-sm font-semibold">Could not load profile</p>
      <p className="text-sm text-muted-foreground max-w-xs">{message}</p>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
type ModalType = 'availability' | 'language' | 'education' | 'certification' | 'award' | 'workHistory' | 'skills' | 'expertise' | 'basicInfo' | null

export default function WorkerProfilePage() {
  const [profile, setProfile] = React.useState<Profile | null>(null)
  const [wp, setWp] = React.useState<WorkerProfile | null>(null)
  const [userMetadata, setUserMetadata] = React.useState<UserMetadata | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [modal, setModal] = React.useState<ModalType>(null)
  const [showCompletion, setShowCompletion] = React.useState(true)
  const [submitting, setSubmitting] = React.useState(false)
  const [showSkillInput, setShowSkillInput] = React.useState(false)
  const [showExpertiseInput, setShowExpertiseInput] = React.useState(false)

  React.useEffect(() => {
    async function load() {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) { setError('You must be logged in to view this page.'); setLoading(false); return }
        setUserMetadata((user.user_metadata ?? null) as UserMetadata | null)
        const [{ data: prof, error: profError }, { data: workerProf, error: wpError }] = await Promise.all([
          supabase.from('profiles').select('id, full_name, phone, location, avatar_url, bio, status').eq('id', user.id).single(),
          supabase.from('worker_profiles').select('*').eq('worker_id', user.id).single(),
        ])
        if (profError) { setError(profError.code === 'PGRST116' ? 'Profile not found. Please complete onboarding first.' : `Failed to load profile: ${profError.message}`); setLoading(false); return }
        if (wpError) { setError(wpError.code === 'PGRST116' ? 'Worker profile not found. Please contact support.' : `Failed to load worker profile (${wpError.code}): ${wpError.message}`); setLoading(false); return }
        if (prof) setProfile(prof)
        if (workerProf) setWp(workerProf)
      } catch (e) {
        setError('A network error occurred. Please check your connection and try again.')
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  async function saveWp(patch: Partial<WorkerProfile>) {
    if (!wp) return
    setWp({ ...wp, ...patch })
    const { error } = await supabase.from('worker_profiles').update(patch).eq('worker_id', wp.worker_id)
    if (error) console.error('save error:', error)
  }

  async function saveBasicInfo(data: { full_name: string; phone: string; location: string }) {
    if (!profile) return
    setProfile({ ...profile, ...data })
    const { error } = await supabase.from('profiles').update(data).eq('id', profile.id)
    if (error) console.error('save error:', error)
  }

  async function handleSubmitForReview() {
    if (!profile) return
    setSubmitting(true)
    const { error } = await supabase.from('profiles').update({ status: 'pending' }).eq('id', profile.id)
    if (!error) setProfile(prev => prev ? { ...prev, status: 'pending' } : prev)
    setSubmitting(false)
  }

  function addLanguage(lang: Language) {
    if (!wp) return
    const updated = [...wp.languages, lang]
    saveWp({ languages: updated })
  }

  function addEducation(edu: Education) {
    if (!wp) return
    saveWp({ education: [...wp.education, edu] })
  }

  function addCertification(cert: Certification) {
    if (!wp) return
    saveWp({ certifications: [...wp.certifications, cert] })
  }

  function addAward(award: Award) {
    if (!wp) return
    saveWp({ awards: [...wp.awards, award] })
  }

  function addWorkHistory(job: WorkHistory) {
    if (!wp) return
    saveWp({ professional_history: [...wp.professional_history, job] })
  }

  function addSkill(skill: string) {
    if (!wp || wp.professional_skills.includes(skill) || wp.professional_skills.length >= 10) return
    saveWp({ professional_skills: [...wp.professional_skills, skill] })
  }

  function removeSkill(skill: string) {
    if (!wp) return
    saveWp({ professional_skills: wp.professional_skills.filter(s => s !== skill) })
  }

  function addExpertise(exp: string) {
    if (!wp || wp.personal_expertise.includes(exp) || wp.personal_expertise.length >= 10) return
    saveWp({ personal_expertise: [...wp.personal_expertise, exp] })
  }

  function removeExpertise(exp: string) {
    if (!wp) return
    saveWp({ personal_expertise: wp.personal_expertise.filter(e => e !== exp) })
  }

  const completionItems: CompletionItem[] = wp && profile ? [
    {
      label: 'Add your name, phone, and location',
      done: !!(profile.full_name && profile.phone && profile.location),
      required: true,
      onClick: () => setModal('basicInfo'),
    },
    { label: 'Set your availability', done: !!wp.available_from, required: true },
    { label: 'Upload your resume / CV', done: !!wp.resume_path, required: true },
    { label: 'Add LinkedIn profile (or mark as none)', done: !!(wp.linkedin_url || wp.no_linkedin), required: false },
    { label: 'Add professional skills', done: wp.professional_skills.length > 0, required: false },
    { label: 'Add languages', done: wp.languages.length > 0, required: false },
    { label: 'Add education', done: wp.education.length > 0, required: false },
  ] : []

  const canSubmit = completionItems.filter(i => i.required).every(i => i.done) && profile?.status === 'onboarding'

  // Pre-fill basic info from the profile, falling back to what was captured at signup
  const basicInfoPrefill = {
    full_name: profile?.full_name || userMetadata?.full_name || '',
    phone: profile?.phone || userMetadata?.phone || '',
    location: profile?.location || userMetadata?.country || '',
  }
  const basicInfoPrefilledFromSignup = !!(
    !profile?.full_name && !profile?.phone && !profile?.location &&
    (userMetadata?.full_name || userMetadata?.phone || userMetadata?.country)
  )

  if (loading) return <div className="flex h-full items-center justify-center p-8"><span className="text-sm text-muted-foreground">Loading profile…</span></div>
  if (error || !profile || !wp) return <ProfileError message={error ?? 'Profile data is incomplete.'} />

  return (
    <div className="flex flex-col gap-y-4 p-4 sm:p-8 max-w-7xl mx-auto w-full">

      <SubmitBanner status={profile.status} canSubmit={canSubmit} submitting={submitting} onSubmit={handleSubmitForReview} />

      {/* ── Header card ── */}
      <div className="rounded-lg border border-border overflow-hidden">
        <div className="border-b border-border bg-white dark:bg-card p-4 sm:p-9">
          <div className="flex flex-wrap gap-4 justify-center sm:justify-start items-center">
            <div className="relative group cursor-pointer self-center">
              {profile.avatar_url ? (
                <Image src={profile.avatar_url} alt={profile.full_name} width={96} height={96} className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover" />
              ) : (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-cyan-950 flex items-center justify-center text-white text-2xl sm:text-4xl font-semibold">
                  {getInitials(profile.full_name)}
                </div>
              )}
              <div className="absolute bottom-0 right-0 hidden group-hover:flex size-8 items-center justify-center rounded-sm bg-background shadow cursor-pointer">
                <CameraIcon className="size-4 text-muted-foreground" />
              </div>
            </div>
            <div className="flex flex-col flex-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl sm:text-3xl font-semibold mb-2">{profile.full_name.split(' ')[0]}</h1>
                <button onClick={() => setModal('basicInfo')}
                  className="size-8 flex items-center justify-center rounded-md hover:bg-accent text-muted-foreground cursor-pointer transition-colors -mt-1.5"
                  aria-label="Edit name, phone, and location">
                  <PencilIcon className="size-3.5" />
                </button>
              </div>
              <div className="text-sm text-muted-foreground flex flex-wrap justify-center sm:justify-start gap-3">
                {profile.location && <span>{profile.location}</span>}
                {wp.available_from && (
                  <div className="flex items-center gap-1">
                    <ClockIcon className="size-4" aria-hidden />
                    <span>Available from {formatDate(wp.available_from)}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="rounded-xl border-2 border-border bg-slate-100 dark:bg-slate-800 min-w-56 w-full sm:w-auto">
              <div className="p-4 flex flex-col gap-1">
                <div className="flex items-center justify-between font-semibold text-base sm:text-lg">
                  <span>Availability</span>
                  <button onClick={() => setModal('availability')}
                    className="size-9 flex items-center justify-center rounded-md hover:bg-accent cursor-pointer transition-colors" aria-label="Edit availability">
                    <PencilIcon className="size-4" />
                  </button>
                </div>
                <p className="text-sm font-normal text-muted-foreground">
                  {AVAILABILITY_LABELS[wp.availability_hours]}
                  {wp.available_from && `, starting ${formatDate(wp.available_from)}`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Two-column body ── */}
      <div className="grid grid-cols-12 gap-4">

        {/* ── Left column ── */}
        <div className="col-span-12 lg:col-span-5 xl:col-span-4 flex flex-col gap-4">

          {showCompletion && profile.status !== 'approved' && (
            <ProfileCompletion items={completionItems} onDismiss={() => setShowCompletion(false)} />
          )}

          {/* Languages */}
          <div className="rounded-lg border border-border bg-white dark:bg-card p-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold">Languages</h2>
              <button onClick={() => setModal('language')}
                className="inline-flex items-center justify-center size-9 rounded-md hover:bg-accent text-muted-foreground cursor-pointer transition-colors">
                <PlusIcon className="size-4" />
              </button>
            </div>
            {wp.languages.length === 0 ? (
              <p className="text-sm text-muted-foreground">No languages added yet.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {wp.languages.map((lang, i) => (
                  <div key={i} className="group flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">{lang.language}</p>
                      <p className="text-sm text-muted-foreground">{lang.proficiency}</p>
                    </div>
                    <button className="invisible group-hover:visible size-9 flex items-center justify-center rounded-md hover:bg-accent cursor-pointer">
                      <PencilIcon className="size-3.5 text-muted-foreground" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Education */}
          <div className="rounded-lg border border-border bg-white dark:bg-card p-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold">Education</h2>
              <button onClick={() => setModal('education')}
                className="inline-flex items-center justify-center size-9 rounded-md hover:bg-accent text-muted-foreground cursor-pointer transition-colors">
                <PlusIcon className="size-4" />
              </button>
            </div>
            {wp.education.length === 0 ? (
              <p className="text-sm text-muted-foreground">No education added yet.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {wp.education.map((edu, i) => (
                  <div key={i} className="group flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">{edu.degree}</p>
                      <p className="text-sm text-muted-foreground">
                        {edu.institution}
                        <span className="mx-2 border-l border-black/30 h-3 inline-block" />
                        {edu.start_year} – {edu.end_year ?? 'Present'}
                      </p>
                    </div>
                    <button className="invisible group-hover:visible size-9 flex items-center justify-center rounded-md hover:bg-accent cursor-pointer">
                      <PencilIcon className="size-3.5 text-muted-foreground" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Certifications */}
          <div className="rounded-lg border border-border bg-white dark:bg-card p-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold">Certifications &amp; licences</h2>
              <button onClick={() => setModal('certification')}
                className="inline-flex items-center justify-center size-9 rounded-md hover:bg-accent text-muted-foreground cursor-pointer transition-colors">
                <PlusIcon className="size-4" />
              </button>
            </div>
            {wp.certifications.length === 0 ? (
              <>
                <p className="text-sm font-semibold">None yet</p>
                <p className="text-sm text-muted-foreground">Add your certifications and licences</p>
              </>
            ) : (
              <div className="flex flex-col gap-3">
                {wp.certifications.map((cert, i) => (
                  <div key={i} className="group flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">{cert.name}</p>
                      <p className="text-sm text-muted-foreground">{cert.issuer} · {cert.year}</p>
                    </div>
                    <button className="invisible group-hover:visible size-9 flex items-center justify-center rounded-md hover:bg-accent cursor-pointer">
                      <PencilIcon className="size-3.5 text-muted-foreground" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Awards */}
          <div className="rounded-lg border border-border bg-white dark:bg-card p-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold">Awards &amp; publications</h2>
              <button onClick={() => setModal('award')}
                className="inline-flex items-center justify-center size-9 rounded-md hover:bg-accent text-muted-foreground cursor-pointer transition-colors">
                <PlusIcon className="size-4" />
              </button>
            </div>
            {wp.awards.length === 0 ? (
              <>
                <p className="text-sm font-semibold">None yet</p>
                <p className="text-sm text-muted-foreground">Add your awards and publications</p>
              </>
            ) : (
              <div className="flex flex-col gap-3">
                {wp.awards.map((award, i) => (
                  <div key={i}>
                    <p className="text-sm font-semibold">{award.title}</p>
                    <p className="text-sm text-muted-foreground">{award.publisher} · {award.year}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Right column ── */}
        <div className="col-span-12 lg:col-span-7 xl:col-span-8 flex flex-col gap-4">

          <ResumeSection
            resumePath={wp.resume_path}
            resumeFilename={wp.resume_filename}
            onUploaded={(path, filename) => setWp(prev => prev ? { ...prev, resume_path: path, resume_filename: filename } : prev)}
          />

          {/* LinkedIn */}
          <div className="rounded-lg border border-border bg-white dark:bg-card p-6">
            <h2 className="text-lg font-semibold mb-1">LinkedIn</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Paste your LinkedIn profile URL. If you don&apos;t have one, check the box below.
            </p>
            <label className="block text-sm font-semibold mb-1" htmlFor="linkedin">LinkedIn profile URL</label>
            <input id="linkedin" type="url" defaultValue={wp.linkedin_url ?? ''} placeholder="Paste the URL here…"
              onBlur={e => saveWp({ linkedin_url: e.target.value || null })}
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-transparent focus:outline-none focus:ring-2 focus:ring-ring" />
            <label className="flex items-center gap-2 mt-3 cursor-pointer text-sm">
              <input type="checkbox" checked={wp.no_linkedin} onChange={e => saveWp({ no_linkedin: e.target.checked })} className="size-4 rounded border-input" />
              I don&apos;t have a LinkedIn profile
            </label>
            {wp.linkedin_url && (
              <a href={wp.linkedin_url} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 mt-3 text-sm text-blue-600 hover:underline">
                View profile <SquareArrowOutUpRightIcon className="size-3.5" />
              </a>
            )}
          </div>

          {/* Professional skills */}
          <div className="rounded-lg border border-border bg-white dark:bg-card p-6">
            <h2 className="text-lg font-semibold mb-1">Professional skills</h2>
            <p className="text-sm text-muted-foreground mb-4">
              What are your areas of greatest professional expertise? Add up to 10 top skills.
            </p>
            <div className="flex flex-wrap gap-2 mb-4">
              {wp.professional_skills.map(skill => (
                <div key={skill} className="group flex items-center gap-2 rounded-md border border-border px-2 py-1 hover:bg-muted text-sm">
                  <span>{skill}</span>
                  <button onClick={() => removeSkill(skill)} className="hover:bg-muted">
                    <XIcon className="size-3.5 text-muted-foreground cursor-pointer" />
                  </button>
                </div>
              ))}
            </div>
            {showSkillInput ? (
              <SkillInput
                suggestions={SKILL_SUGGESTIONS}
                onAdd={skill => addSkill(skill)}
                onClose={() => setShowSkillInput(false)}
                placeholder="Skill name"
              />
            ) : wp.professional_skills.length < 10 && (
              <button onClick={() => setShowSkillInput(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary text-secondary-foreground text-sm font-medium hover:bg-secondary/80 transition-colors cursor-pointer">
                <PlusIcon className="size-4" />
                Add top skills
              </button>
            )}
          </div>

          {/* Personal expertise */}
          <div className="rounded-lg border border-border bg-white dark:bg-card p-6">
            <h2 className="text-lg font-semibold mb-1">Personal expertise</h2>
            <p className="text-sm text-muted-foreground mb-1">
              What do you consider yourself an expert in outside of your professional field? Add up to 10.
            </p>
            <p className="text-sm text-muted-foreground mb-4">Examples: Falconry, Bell restoration, Poetry.</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {wp.personal_expertise.map(exp => (
                <div key={exp} className="group flex items-center gap-2 rounded-md border border-border px-2 py-1 hover:bg-muted text-sm">
                  <span>{exp}</span>
                  <button onClick={() => removeExpertise(exp)} className="hover:bg-muted">
                    <XIcon className="size-3.5 text-muted-foreground cursor-pointer" />
                  </button>
                </div>
              ))}
            </div>
            {showExpertiseInput ? (
              <SkillInput
                suggestions={[]}
                onAdd={exp => addExpertise(exp)}
                onClose={() => setShowExpertiseInput(false)}
                placeholder="Add unique expertise"
                maxLength={60}
              />
            ) : wp.personal_expertise.length < 10 && (
              <button onClick={() => setShowExpertiseInput(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary text-secondary-foreground text-sm font-medium hover:bg-secondary/80 transition-colors cursor-pointer">
                <PlusIcon className="size-4" />
                Add unique expertise
              </button>
            )}
          </div>

          {/* Professional history */}
          <div className="rounded-lg border border-border bg-white dark:bg-card p-6">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-lg font-semibold">Professional history</h2>
              <button onClick={() => setModal('workHistory')}
                className="inline-flex items-center justify-center size-9 rounded-md hover:bg-accent text-muted-foreground cursor-pointer transition-colors">
                <PlusIcon className="size-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mb-3">Professional experiences from most to least recent</p>
            {wp.professional_history.length === 0 ? (
              <>
                <p className="text-sm font-semibold">None yet</p>
                <p className="text-sm text-muted-foreground mb-3">Add your professional history to strengthen your profile</p>
                <button onClick={() => setModal('workHistory')}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary text-secondary-foreground text-sm font-medium hover:bg-secondary/80 transition-colors cursor-pointer">
                  <PlusIcon className="size-4" />
                  Add experience
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-4">
                {wp.professional_history.map((job, i) => (
                  <div key={i} className="group flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold">{job.title}</p>
                      <p className="text-sm text-muted-foreground">{job.company} · {job.start_year} – {job.end_year ?? 'Present'}</p>
                      {job.description && <p className="text-sm text-muted-foreground mt-1">{job.description}</p>}
                    </div>
                    <button className="invisible group-hover:visible size-9 flex items-center justify-center rounded-md hover:bg-accent cursor-pointer shrink-0">
                      <PencilIcon className="size-3.5 text-muted-foreground" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      {modal === 'basicInfo' && (
        <BasicInfoModal
          initialName={basicInfoPrefill.full_name}
          initialPhone={basicInfoPrefill.phone}
          initialLocation={basicInfoPrefill.location}
          locationLabel="State in Nigeria"
          prefilledFromSignup={basicInfoPrefilledFromSignup}
          onClose={() => setModal(null)}
          onSave={saveBasicInfo}
        />
      )}
      {modal === 'availability' && (
        <AvailabilityModal
          current={wp.availability_hours}
          currentDate={wp.available_from}
          onClose={() => setModal(null)}
          onSave={async (hours, date) => { await saveWp({ availability_hours: hours, available_from: date || null }); setModal(null) }}
        />
      )}
      {modal === 'language' && (
        <LanguageModal onClose={() => setModal(null)} onSaved={addLanguage} />
      )}
      {modal === 'education' && (
        <EducationModal onClose={() => setModal(null)} onSaved={addEducation} />
      )}
      {modal === 'certification' && (
        <CertificationModal onClose={() => setModal(null)} onSaved={addCertification} />
      )}
      {modal === 'award' && (
        <AwardModal onClose={() => setModal(null)} onSaved={addAward} />
      )}
      {modal === 'workHistory' && (
        <WorkHistoryModal onClose={() => setModal(null)} onSaved={addWorkHistory} />
      )}
    </div>
  )
}