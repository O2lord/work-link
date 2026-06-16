'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PageShell, EmptyState, LoadingSpinner } from '@/components/ui'
import CreateMatchForm from '@/components/admin/CreateMatchForm'
import MatchPair from '@/components/admin/MatchPair'
import AssignManagerModal from '@/components/admin/AssignManagerModal'
import Link from 'next/link'
import type { Match, Profile, MatchStatus } from '@/types'

const supabase = createClient()

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    active:     { bg: 'var(--emerald-light)', color: 'var(--emerald)' },
    paused:     { bg: 'var(--gold-light)',    color: 'var(--gold-dark)' },
    terminated: { bg: '#fee2e2',              color: '#991b1b' },
  }
  const s = map[status] ?? { bg: 'var(--surface-muted)', color: 'var(--foreground-subtle)' }
  return (
    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full inline-block"
      style={{ background: s.bg, color: s.color }}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

function ActionBtn({
  onClick, variant, children,
}: {
  onClick: () => void
  variant: 'gold' | 'emerald' | 'red' | 'neutral'
  children: React.ReactNode
}) {
  const styles = {
    gold:    { background: 'var(--gold-light)',    color: 'var(--gold-dark)',          border: '0.5px solid var(--gold)' },
    emerald: { background: 'var(--emerald-light)', color: 'var(--emerald)',            border: '0.5px solid var(--emerald)' },
    red:     { background: '#fee2e2',              color: '#991b1b',                   border: '0.5px solid #fca5a5' },
    neutral: { background: 'var(--surface-muted)', color: 'var(--foreground-muted)',   border: '0.5px solid var(--border)' },
  }
  return (
    <button onClick={onClick}
      className="text-[11px] font-medium rounded-md px-2.5 py-1 transition-opacity"
      style={styles[variant]}>
      {children}
    </button>
  )
}

interface MatchWithAM extends Match {
  account_manager_id: string | null
  account_manager_name: string | null
}

export default function AdminMatchesPage() {
  const [matches, setMatches]               = useState<MatchWithAM[]>([])
  const [approvedOwners, setApprovedOwners] = useState<Profile[]>([])
  const [approvedWorkers, setApprovedWorkers] = useState<Profile[]>([])
  const [loading, setLoading]               = useState(true)
  const [showForm, setShowForm]             = useState(false)
  const [assigningMatch, setAssigningMatch] = useState<MatchWithAM | null>(null)

  useEffect(() => {
    async function load() {
      const [{ data: matchData }, { data: owners }, { data: workers }] = await Promise.all([
        supabase
          .from('matches')
          .select(`
            *,
            owner:profiles!matches_owner_id_fkey(id, full_name, country),
            worker:profiles!matches_worker_id_fkey(id, full_name, country),
            account_manager:profiles!matches_account_manager_id_fkey(id, full_name)
          `)
          .order('matched_on', { ascending: false }),
        supabase.from('profiles').select('*').eq('role', 'owner').eq('status', 'approved'),
        supabase.from('profiles').select('*').eq('role', 'worker').eq('status', 'approved'),
      ])

      type RawMatch = Match & {
        account_manager_id: string | null
        account_manager: { id: string; full_name: string } | { id: string; full_name: string }[] | null
      }
      const enriched = (matchData ?? [] as RawMatch[]).map((m: RawMatch) => {
        const am = Array.isArray(m.account_manager) ? m.account_manager[0] : m.account_manager
        return {
          ...m,
          account_manager_id:   m.account_manager_id ?? null,
          account_manager_name: am?.full_name ?? null,
        } as MatchWithAM
      })

      setMatches(enriched)
      setApprovedOwners(owners ?? [])
      setApprovedWorkers(workers ?? [])
      setLoading(false)
    }
    load()
  }, [])

  async function updateMatchStatus(matchId: string, status: MatchStatus) {
    await supabase.from('matches').update({ status }).eq('id', matchId)
    setMatches(prev => prev.map(m => m.id === matchId ? { ...m, status } : m))
  }

  function handleAMAssigned(matchId: string, manager: { id: string; full_name: string }) {
    setMatches(prev =>
      prev.map(m =>
        m.id === matchId
          ? { ...m, account_manager_id: manager.id, account_manager_name: manager.full_name }
          : m
      )
    )
  }

  if (loading) return <PageShell title="Matches"><LoadingSpinner /></PageShell>

  return (
    <PageShell
      title="Matches"
      description="Link account owners with workers and assign account managers"
      action={
        <button
          onClick={() => setShowForm(v => !v)}
          className="rounded-lg px-4 py-2 text-sm font-medium transition-colors"
          style={{
            background: showForm ? 'var(--surface-slate)' : 'var(--gold)',
            color: showForm ? 'var(--foreground-muted)' : '#fff',
          }}
        >
          {showForm ? 'Cancel' : '+ New match'}
        </button>
      }
    >
      {showForm && (
        <CreateMatchForm
          approvedOwners={approvedOwners}
          approvedWorkers={approvedWorkers}
          onMatchCreated={(match) => {
            const m = match as MatchWithAM
            setMatches(prev => [{
              ...m,
              account_manager_id: m.account_manager_id ?? null,
              account_manager_name: null,
            } as MatchWithAM, ...prev])
            setShowForm(false)
          }}
          onCancel={() => setShowForm(false)}
        />
      )}

      <div className="rounded-xl border overflow-hidden"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>

        <div className="flex items-center gap-2 px-5 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="w-[3px] h-4 rounded-full flex-shrink-0" style={{ background: 'var(--gold)' }} />
          <h3 className="text-xs font-medium uppercase tracking-widest"
            style={{ color: 'var(--foreground-subtle)' }}>All matches</h3>
          {matches.length > 0 && (
            <span className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full"
              style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}>
              {matches.length} {matches.length === 1 ? 'match' : 'matches'}
            </span>
          )}
        </div>

        {matches.length === 0 ? (
          <EmptyState message="No matches yet. Create one above." />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-faint)' }}>
            {/* Column headers — 8 cols now (added View) */}
            <div className="px-5 py-2.5 grid grid-cols-8 gap-4 text-[11px] font-medium uppercase tracking-widest"
              style={{ color: 'var(--foreground-subtle)', background: 'var(--surface-muted)' }}>
              <span className="col-span-2">Pair</span>
              <span>Date</span>
              <span>Status</span>
              <span className="col-span-2">Account manager</span>
              <span></span>
            </div>

            {matches.map((match) => {
              const owner  = match.owner  as unknown as Profile
              const worker = match.worker as unknown as Profile
              return (
                <div key={match.id} className="px-5 py-4 grid grid-cols-8 gap-4 items-center">

                  {/* Pair */}
                  <div className="col-span-2">
                    <MatchPair
                      ownerName={owner?.full_name  ?? 'Unknown'}
                      workerName={worker?.full_name ?? 'Unknown'}
                      ownerCountry={owner?.country  ?? undefined}
                      workerCountry={worker?.country ?? undefined}
                    />
                  </div>

                  {/* Date */}
                  <span className="text-sm" style={{ color: 'var(--foreground-muted)' }}>
                    {new Date(match.matched_on).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric',
                    })}
                  </span>

                  {/* Status */}
                  <StatusBadge status={match.status} />

                  {/* Account manager */}
                  <div className="col-span-2 flex items-center gap-2">
                    {match.account_manager_name ? (
                      <div>
                        <p className="text-xs font-medium" style={{ color: 'var(--foreground)' }}>
                          {match.account_manager_name}
                        </p>
                        <button
                          onClick={() => setAssigningMatch(match)}
                          className="text-[10px] mt-0.5 transition-colors"
                          style={{ color: 'var(--gold-dark)' }}
                        >
                          Change →
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setAssigningMatch(match)}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-md transition-colors"
                        style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)', border: '0.5px solid var(--gold)' }}
                      >
                        + Assign AM
                      </button>
                    )}
                  </div>

                  {/* View detail */}
                  <Link
                    href={`/admin/matches/${match.id}`}
                    className="text-[11px] font-medium px-3 py-1.5 rounded-md transition-colors text-center"
                    style={{ background: 'var(--gold-light)', color: 'var(--gold-dark)' }}
                  >
                    View →
                  </Link>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {assigningMatch && (
        <AssignManagerModal
          matchId={assigningMatch.id}
          currentManagerId={assigningMatch.account_manager_id}
          currentManagerName={assigningMatch.account_manager_name}
          onClose={() => setAssigningMatch(null)}
          onAssigned={handleAMAssigned}
        />
      )}
    </PageShell>
  )
}