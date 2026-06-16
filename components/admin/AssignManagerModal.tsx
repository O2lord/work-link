'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { XIcon, CheckIcon } from 'lucide-react'

const supabase = createClient()

interface AccountManager {
  id: string
  full_name: string
  promoted_at: string | null
  assigned_count?: number
}

interface AssignManagerModalProps {
  matchId: string
  currentManagerId: string | null
  currentManagerName: string | null
  onClose: () => void
  onAssigned: (matchId: string, manager: AccountManager) => void
}

export default function AssignManagerModal({
  matchId,
  currentManagerId,
  currentManagerName,
  onClose,
  onAssigned,
}: AssignManagerModalProps) {
  const [managers, setManagers] = useState<AccountManager[]>([])
  const [selected, setSelected] = useState<string>(currentManagerId ?? '')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadManagers() {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, promoted_at')
        .eq('role', 'account_manager')
        .eq('status', 'approved')
        .order('full_name')

      if (!data) { setLoading(false); return }

      // Count how many active matches each AM is assigned to
      const enriched = await Promise.all(
        data.map(async (am) => {
          const { count } = await supabase
            .from('matches')
            .select('*', { count: 'exact', head: true })
            .eq('account_manager_id', am.id)
            .eq('status', 'active')

          return { ...am, assigned_count: count ?? 0 }
        })
      )

      setManagers(enriched)
      setLoading(false)
    }
    loadManagers()
  }, [])

  async function handleAssign() {
    if (!selected) return
    setSaving(true)
    setError(null)

    const { error: err } = await supabase
      .from('matches')
      .update({ account_manager_id: selected })
      .eq('id', matchId)

    if (err) {
      setError(err.message)
      setSaving(false)
      return
    }

    const manager = managers.find(m => m.id === selected)!
    onAssigned(matchId, manager)
    setSaving(false)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
              Assign account manager
            </h2>
            {currentManagerName && (
              <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
                Currently: {currentManagerName}
              </p>
            )}
          </div>
          <button onClick={onClose}
            className="size-8 flex items-center justify-center rounded-md hover:bg-accent transition-colors"
            style={{ color: 'var(--foreground-subtle)' }}>
            <XIcon className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4">
          {loading ? (
            <p className="text-sm text-center py-4" style={{ color: 'var(--foreground-subtle)' }}>
              Loading account managers…
            </p>
          ) : managers.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm font-medium" style={{ color: 'var(--foreground-muted)' }}>
                No account managers yet
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--foreground-subtle)' }}>
                Promote a worker to account manager in the Users page first.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {managers.map((am) => {
                const isSelected = selected === am.id
                const isCurrent  = currentManagerId === am.id
                return (
                  <button
                    key={am.id}
                    onClick={() => setSelected(am.id)}
                    className="flex items-center justify-between w-full rounded-lg px-4 py-3 text-left transition-colors"
                    style={{
                      background: isSelected ? 'var(--gold-light)' : 'var(--surface-muted)',
                      border: `1px solid ${isSelected ? 'var(--gold)' : 'var(--border)'}`,
                    }}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                          {am.full_name}
                        </p>
                        {isCurrent && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded"
                            style={{ background: 'var(--emerald-light)', color: 'var(--emerald)' }}>
                            Current
                          </span>
                        )}
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--foreground-subtle)' }}>
                        {am.assigned_count} active match{am.assigned_count !== 1 ? 'es' : ''}
                        {am.promoted_at && ` · Promoted ${new Date(am.promoted_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`}
                      </p>
                    </div>
                    {isSelected && <CheckIcon className="size-4 flex-shrink-0" style={{ color: 'var(--gold-dark)' }} />}
                  </button>
                )
              })}
            </div>
          )}

          {error && (
            <p className="mt-3 text-xs rounded-lg px-3 py-2"
              style={{ background: '#fee2e2', color: '#991b1b' }}>{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t"
          style={{ borderColor: 'var(--border-subtle)' }}>
          <button onClick={onClose}
            className="text-sm px-4 py-2 rounded-lg border transition-colors"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground-muted)' }}>
            Cancel
          </button>
          <button
            onClick={handleAssign}
            disabled={!selected || saving || selected === currentManagerId}
            className="text-sm font-medium px-5 py-2 rounded-lg transition-colors disabled:opacity-40"
            style={{ background: 'var(--gold)', color: '#fff' }}
          >
            {saving ? 'Assigning…' : 'Assign'}
          </button>
        </div>
      </div>
    </div>
  )
}