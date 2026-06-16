'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import EarningsBreakdown from './EarningsBreakdown'
import type { Profile, Match } from '@/types'

const supabase = createClient()

type ManagerOption = Pick<Profile, 'id' | 'full_name'>

interface CreateMatchFormProps {
  approvedOwners: Profile[]
  approvedWorkers: Profile[]
  onMatchCreated: (match: Match) => void
  onCancel: () => void
}

export default function CreateMatchForm({
  approvedOwners,
  approvedWorkers,
  onMatchCreated,
  onCancel,
}: CreateMatchFormProps) {
  const [selectedOwner, setSelectedOwner] = useState('')
  const [selectedWorker, setSelectedWorker] = useState('')
  const [selectedManager, setSelectedManager] = useState('')
  const [managers, setManagers] = useState<ManagerOption[]>([])
  const [hourlyRate, setHourlyRate] = useState('16')
  const [weeklyHours, setWeeklyHours] = useState('40')
  const [platform, setPlatform] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase
      .from('profiles')
      .select('id, full_name')
      .eq('role', 'account_manager')
      .eq('status', 'approved')
      .order('full_name')
      .then(({ data }) => setManagers(data ?? []))
  }, [])

  useEffect(() => {
    async function fetchPlatform() {
      if (!selectedOwner) {
        setPlatform(null)
        return
      }
      const { data } = await supabase
        .from('intake_forms')
        .select('platform')
        .eq('user_id', selectedOwner)
        .single()
      setPlatform(data?.platform ?? null)
    }
    fetchPlatform()
  }, [selectedOwner])

  const gross = parseFloat(hourlyRate || '0') * parseInt(weeklyHours || '0')
  const showPreview = gross > 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedOwner || !selectedWorker) return
    setCreating(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const matchPayload: {
      owner_id: string
      worker_id: string
      status: string
      matched_by: string
      account_manager_id?: string
      platform?: string
    } = {
      owner_id: selectedOwner,
      worker_id: selectedWorker,
      status: 'active',
      matched_by: user.id,
      ...(platform && { platform }),
    }
    if (selectedManager) matchPayload.account_manager_id = selectedManager

    const { data: matchData, error: matchError } = await supabase
      .from('matches')
      .insert(matchPayload)
      .select()
      .single()

    if (matchError) { setError(matchError.message); setCreating(false); return }

    const { error: contractError } = await supabase.from('contracts').insert({
      match_id: matchData.id,
      hourly_rate: parseFloat(hourlyRate),
      weekly_hours: parseInt(weeklyHours),
      payment_day: 'wednesday',
      start_date: new Date().toISOString().split('T')[0],
      status: 'active',
    })

    if (contractError) { setError(contractError.message); setCreating(false); return }

    const { data: refreshed } = await supabase
      .from('matches')
      .select('*, owner:profiles!matches_owner_id_fkey(id, full_name, country), worker:profiles!matches_worker_id_fkey(id, full_name, country)')
      .eq('id', matchData.id)
      .single()

    if (refreshed) onMatchCreated(refreshed as unknown as Match)
    setCreating(false)
  }

  const inputCls = 'w-full border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-foreground-subtle transition-colors bg-surface'
  const labelCls = 'block text-xs text-foreground-subtle mb-1.5'

  return (
    <div className="bg-surface rounded-xl border border-border-faint p-6 mb-6">
      <h3 className="text-sm font-medium text-foreground-muted mb-5">Create new match</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          {/* Owner select */}
          <div>
            <label className={labelCls}>Account owner</label>
            <select
              required
              value={selectedOwner}
              onChange={(e) => setSelectedOwner(e.target.value)}
              className={inputCls}
            >
              <option value="">Select owner…</option>
              {approvedOwners.map((o) => (
                <option key={o.id} value={o.id}>{o.full_name} ({o.country})</option>
              ))}
            </select>
          </div>

          {/* Worker select */}
          <div>
            <label className={labelCls}>Worker</label>
            <select
              required
              value={selectedWorker}
              onChange={(e) => setSelectedWorker(e.target.value)}
              className={inputCls}
            >
              <option value="">Select worker…</option>
              {approvedWorkers.map((w) => (
                <option key={w.id} value={w.id}>{w.full_name} ({w.country})</option>
              ))}
            </select>
          </div>

          {/* Hourly rate */}
          <div>
            <label className={labelCls}>Hourly rate (USD)</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-foreground-subtle">$</span>
              <input
                type="number" required min="5" max="100" step="0.5"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className={`${inputCls} pl-7`}
              />
            </div>
          </div>

          {/* Weekly hours */}
          <div>
            <label className={labelCls}>Weekly hours target</label>
            <input
              type="number" required min="1" max="60"
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
              className={inputCls}
            />
          </div>

          {/* Account manager — spans full width */}
          <div className="col-span-2">
            <label className={labelCls}>
              Account manager
              <span className="ml-1 opacity-50">(optional — can be assigned later)</span>
            </label>
            <select
              value={selectedManager}
              onChange={(e) => setSelectedManager(e.target.value)}
              className={inputCls}
            >
              <option value="">No account manager yet…</option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>{m.full_name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Earnings preview */}
        {showPreview && (
          <EarningsBreakdown
            gross={gross}
            workerShare={gross * 0.30}
            ownerShare={gross * 0.40}
            platformFee={gross * 0.30}
          />
        )}

        {error && (
          <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={creating}
            className="bg-foreground text-white rounded-lg px-5 py-2.5 text-sm font-medium hover:bg-foreground-muted disabled:opacity-50 transition-colors"
          >
            {creating ? 'Creating…' : 'Create match & contract'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="text-sm text-foreground-subtle hover:text-foreground-muted transition-colors px-3"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}