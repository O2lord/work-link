'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { UploadIcon, SendIcon, CheckCircleIcon } from 'lucide-react'

interface Props {
  userId: string
  fullName: string
  role: 'owner' | 'worker'
  hasCompletedPayment: boolean
}

function deriveInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 3)
}

type SubmitState = 'idle' | 'form' | 'submitting' | 'done' | 'already'

export default function TestimonialSubmission({
  userId,
  fullName,
  role,
  hasCompletedPayment,
}: Props) {
  const supabase = createClient()
  const fileRef = useRef<HTMLInputElement>(null)

  const [state, setState] = useState<SubmitState>('idle')
  const [initials, setInitials] = useState(deriveInitials(fullName))
  const [quote, setQuote] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!hasCompletedPayment) return
    supabase
      .from('testimonials')
      .select('id, status')
      .eq('user_id', userId)
      .limit(1)
      .then(({ data }) => {
        if (data && data.length > 0) setState('already')
      })
  }, [userId, hasCompletedPayment])

  if (!hasCompletedPayment) return null

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  async function handleSubmit() {
    if (!quote.trim() || !file || !initials.trim()) {
      setError('Please fill in all fields and attach a screenshot.')
      return
    }
    setError(null)
    setState('submitting')

    try {
      const ext = file.name.split('.').pop()
      const path = `${userId}/${Date.now()}.${ext}`
      const { error: uploadErr } = await supabase.storage
        .from('testimonial-screenshots')
        .upload(path, file, { upsert: true })

      if (uploadErr) throw new Error(uploadErr.message)

      const { data: urlData } = supabase.storage
        .from('testimonial-screenshots')
        .getPublicUrl(path)

      const screenshotUrl = urlData.publicUrl

      let platform: string | null = null
      if (role === 'owner') {
        const { data: form } = await supabase
          .from('intake_forms')
          .select('platform')
          .eq('user_id', userId)
          .single() 
        platform = form?.platform ?? null
      } else {
        const { data: match } = await supabase
          .from('matches')
          .select('platform')
          .eq('worker_id', userId)
          .order('matched_on', { ascending: false })
          .limit(1)
          .maybeSingle()
        platform = match?.platform ?? null
      }

      const { error: insertErr } = await supabase.from('testimonials').insert({
        user_id: userId,
        initials: initials.trim().toUpperCase().slice(0, 3),
        role: role === 'owner' ? 'Account Owner' : 'Worker',
        platform,
        quote_text: quote.trim(),
        screenshot_url: screenshotUrl,
        status: 'pending',
      })

      if (insertErr) throw new Error(insertErr.message)
      setState('done')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
      setState('form')
    }
  }

  // ── Already submitted ──
  if (state === 'already') {
    return (
      <div
        className="rounded-xl border px-5 py-4 flex items-center gap-3"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="w-[3px] h-8 rounded-full flex-shrink-0" style={{ background: 'var(--emerald)' }} />
        <div>
          <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
            Testimonial submitted
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
            Your story is under review and will appear on the site once approved.
          </p>
        </div>
        <CheckCircleIcon className="ml-auto size-5 flex-shrink-0" style={{ color: 'var(--emerald)' }} />
      </div>
    )
  }

  // ── Done ──
  if (state === 'done') {
    return (
      <div
        className="rounded-xl border px-5 py-5 text-center"
        style={{ background: 'var(--emerald-light)', borderColor: 'var(--emerald)' }}
      >
        <CheckCircleIcon className="mx-auto mb-2 size-6" style={{ color: 'var(--emerald)' }} />
        <p className="text-sm font-medium" style={{ color: 'var(--emerald)' }}>
          Thanks for sharing your story!
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--emerald)', opacity: 0.8 }}>
          We&apos;ll review it and publish it on the site shortly.
        </p>
      </div>
    )
  }

  // ── Idle CTA ──
  if (state === 'idle') {
    return (
      <div
        className="rounded-xl border px-5 py-4 flex items-center gap-4"
        style={{ background: 'var(--gold-light)', borderColor: 'var(--gold)' }}
      >
        <div className="w-[3px] h-10 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium" style={{ color: 'var(--gold-dark)' }}>
            Share your WorkLink story
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--gold-dark)', opacity: 0.8 }}>
            Got paid? Upload a screenshot and tell others what it&apos;s like — your story helps build trust.
          </p>
        </div>
        <button
          onClick={() => setState('form')}
          className="flex-shrink-0 text-xs font-medium px-3 py-2 rounded-lg transition-opacity hover:opacity-80"
          style={{ background: 'var(--gold)', color: '#fff' }}
        >
          Share story →
        </button>
      </div>
    )
  }

  // ── Form (constrained width, two-column layout) ──
  return (
    <div
      className="rounded-xl border overflow-hidden max-w-2xl"
      style={{ background: 'var(--surface)', borderColor: 'var(--gold)' }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-2 px-5 py-3.5 border-b"
        style={{ background: 'var(--gold-light)', borderColor: 'var(--gold)' }}
      >
        <div className="w-[3px] h-4 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
        <h3
          className="text-xs font-medium uppercase tracking-widest"
          style={{ color: 'var(--gold-dark)' }}
        >
          Share your story
        </h3>
        <button
          onClick={() => setState('idle')}
          className="ml-auto text-xs font-medium transition-opacity hover:opacity-60"
          style={{ color: 'var(--gold-dark)' }}
        >
          Cancel
        </button>
      </div>

      <div className="p-5">
        {/* Two-column: left = fields, right = screenshot */}
        <div className="grid grid-cols-2 gap-5">

          {/* Left column */}
          <div className="flex flex-col gap-4">

            {/* Initials */}
            <div>
              <label
                className="block text-[11px] font-medium uppercase tracking-widest mb-2"
                style={{ color: 'var(--foreground-subtle)' }}
              >
                Display initials
              </label>
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-bold flex-shrink-0"
                  style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}
                >
                  {initials || '??'}
                </div>
                <input
                  type="text"
                  value={initials}
                  onChange={e => setInitials(e.target.value.toUpperCase().slice(0, 3))}
                  maxLength={3}
                  className="w-20 border rounded-lg px-3 py-2 text-sm text-center font-mono focus:outline-none"
                  style={{
                    borderColor: 'var(--border)',
                    background: 'var(--surface-muted)',
                    color: 'var(--foreground)',
                  }}
                  placeholder="AO"
                />
              </div>
              <p className="text-[11px] mt-1.5" style={{ color: 'var(--foreground-subtle)' }}>
                Max 3 characters — edit if needed.
              </p>
            </div>

            {/* Quote */}
            <div className="flex flex-col flex-1">
              <label
                className="block text-[11px] font-medium uppercase tracking-widest mb-2"
                style={{ color: 'var(--foreground-subtle)' }}
              >
                Your story <span style={{ color: 'var(--gold-dark)' }}>*</span>
              </label>
              <textarea
                value={quote}
                onChange={e => setQuote(e.target.value)}
                rows={4}
                maxLength={280}
                placeholder="What has WorkLink meant for you? What changed after joining?"
                className="w-full flex-1 border rounded-lg px-3 py-2.5 text-sm resize-none focus:outline-none transition-colors"
                style={{
                  borderColor: 'var(--border)',
                  background: 'var(--surface-muted)',
                  color: 'var(--foreground)',
                }}
              />
              <p
                className="text-[11px] mt-1 text-right"
                style={{ color: 'var(--foreground-subtle)' }}
              >
                {quote.length}/280
              </p>
            </div>
          </div>

          {/* Right column — screenshot */}
          <div className="flex flex-col gap-2">
            <label
              className="block text-[11px] font-medium uppercase tracking-widest mb-2"
              style={{ color: 'var(--foreground-subtle)' }}
            >
              Earnings screenshot <span style={{ color: 'var(--gold-dark)' }}>*</span>
            </label>

            {preview ? (
              <div
                className="relative rounded-xl overflow-hidden border"
                style={{ borderColor: 'var(--border)' }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full object-contain"
                  style={{}}
                />
                <button
                  onClick={() => { setFile(null); setPreview(null) }}
                  className="absolute top-2 right-2 text-[11px] px-2.5 py-1 rounded-full font-medium"
                  style={{ background: 'rgba(0,0,0,0.6)', color: '#fff' }}
                >
                  Remove
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex-1 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-2 transition-colors hover:border-[var(--gold)]"
                style={{
                  borderColor: 'var(--border)',
                  background: 'var(--surface-muted)',
                  minHeight: '160px',
                }}
              >
                <UploadIcon className="size-5" style={{ color: 'var(--foreground-subtle)' }} />
                <p className="text-xs font-medium" style={{ color: 'var(--foreground-muted)' }}>
                  Upload screenshot
                </p>
                <p className="text-[11px]" style={{ color: 'var(--foreground-subtle)' }}>
                  PNG, JPG, WEBP · max 8MB
                </p>
              </button>
            )}

            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <p
            className="text-xs px-3 py-2 rounded-lg mt-4"
            style={{ color: '#991b1b', background: '#fef2f2' }}
          >
            {error}
          </p>
        )}

        {/* Submit — sits flush at the bottom of the card */}
        <div className="mt-4 pt-4 border-t flex items-center justify-between"
          style={{ borderColor: 'var(--border-subtle)' }}>
          <p className="text-[11px]" style={{ color: 'var(--foreground-subtle)' }}>
            Your story will be reviewed before it goes live.
          </p>
          <button
            onClick={handleSubmit}
            disabled={state === 'submitting' || !quote.trim() || !file}
            className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg transition-all disabled:opacity-40"
            style={{ background: 'var(--gold)', color: '#fff' }}
          >
            <SendIcon className="size-3.5" />
            {state === 'submitting' ? 'Submitting…' : 'Submit for review'}
          </button>
        </div>
      </div>
    </div>
  )
}