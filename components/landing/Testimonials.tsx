'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Testimonial {
  id: string
  initials: string
  role: string
  platform: string | null
  quote_text: string
  screenshot_url: string
  created_at: string
}

function TestimonialCard({ t }: { t: Testimonial }) {
  const [imgOpen, setImgOpen] = useState(false)

  return (
    <>
      <div
        className="flex-shrink-0 w-[340px] rounded-2xl border flex flex-col gap-4 p-6"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {/* Screenshot thumbnail */}
        <button
          onClick={() => setImgOpen(true)}
          className="w-full rounded-xl overflow-hidden border relative group flex-shrink-0"
          style={{ borderColor: 'var(--border)' }}
          aria-label="View earnings screenshot"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={t.screenshot_url}
            alt="Earnings screenshot"
            className="w-full object-contain transition-transform duration-300 group-hover:scale-105"
            draggable={false}
          />
          <div
            className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ background: 'rgba(0,0,0,0.35)' }}
          >
            <span className="text-white text-xs font-medium px-3 py-1.5 rounded-full border border-white/40"
              style={{ background: 'rgba(255,255,255,0.15)' }}>
              View screenshot
            </span>
          </div>
        </button>

        {/* Quote */}
        <p
          className="text-sm leading-relaxed flex-1"
          style={{ color: 'var(--foreground-muted)' }}
        >
          &ldquo;{t.quote_text}&rdquo;
        </p>

        {/* Footer */}
        <div className="flex items-center gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-bold flex-shrink-0"
            style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}
          >
            {t.initials}
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-medium leading-tight" style={{ color: 'var(--foreground)' }}>
              {t.role}
              {t.platform && (
                <span style={{ color: 'var(--foreground-subtle)', fontWeight: 400 }}>
                  {' '}·{' '}{t.platform}
                </span>
              )}
            </p>
          </div>
          {/* Gold accent bar */}
          <div
            className="ml-auto w-[3px] h-8 rounded-full flex-shrink-0"
            style={{ background: 'var(--gold)' }}
          />
        </div>
      </div>

      {/* Lightbox */}
      {imgOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.75)' }}
          onClick={() => setImgOpen(false)}
        >
          <div className="relative max-w-xl w-full" onClick={e => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={t.screenshot_url}
              alt="Earnings screenshot"
              className="w-full rounded-2xl shadow-2xl"
            />
            <button
              onClick={() => setImgOpen(false)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
              style={{ background: 'var(--surface)', color: 'var(--foreground)', border: '1px solid var(--border)' }}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export default function Testimonials() {
  const supabase = createClient()
  const [items, setItems] = useState<Testimonial[]>([])
  const [loading, setLoading] = useState(true)
  const [paused, setPaused] = useState(false)
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    supabase
      .from('testimonials')
      .select('id, initials, role, platform, quote_text, screenshot_url, created_at')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setItems(data ?? [])
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
    }
  }, [])

  function handleTouchStart() {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
    setPaused(true)
  }

  function handleTouchEnd() {
    // Give the user a moment to finish reading before it starts scrolling again
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
    resumeTimerRef.current = setTimeout(() => setPaused(false), 2500)
  }

  if (loading || items.length === 0) return null

  // Duplicate the list so the marquee can loop seamlessly.
  // (If there are very few items, duplicate further so the loop doesn't look sparse.)
  const minCopies = items.length < 4 ? 4 : 2
  const looped = Array.from({ length: minCopies }, () => items).flat()

  // Roughly scale duration to content length so speed feels consistent
  // regardless of how many testimonials exist.
  const duration = Math.max(items.length * 8, 20)

  return (
    <section className="mb-[72px]">
      {/* Header */}
      <div className="flex items-end justify-between mb-6">
        <div>
          <p
            className="text-[11px] font-medium uppercase tracking-widest mb-2"
            style={{ color: 'var(--foreground-subtle)' }}
          >
            Real results
          </p>
          <h2
            className="text-[28px] font-semibold leading-tight tracking-[-0.5px]"
            style={{ color: 'var(--foreground)' }}
          >
            From the people using WorkLink
          </h2>
        </div>
      </div>

      {/* Marquee viewport */}
      <div
        className="marquee-viewport"
        style={{
          maskImage: 'linear-gradient(to right, transparent, black 4%, black 96%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, transparent, black 4%, black 96%, transparent)',
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <div
          className="marquee-track"
          style={{
            animationDuration: `${duration}s`,
            animationPlayState: paused ? 'paused' : 'running',
          }}
        >
          {looped.map((t, i) => (
            <TestimonialCard key={`${t.id}-${i}`} t={t} />
          ))}
        </div>
      </div>
    </section>
  )
}