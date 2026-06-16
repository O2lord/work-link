'use client'

import { useState } from 'react'
import { StatusBadge } from '@/components/ui'
import MatchPair from './MatchPair'
import EarningsBreakdown from './EarningsBreakdown'

interface PaymentCardProps {
  contractId: string
  ownerName: string
  workerName: string
  daysLogged: number
  hoursThisWeek: number
  hourlyRate: number
  grossAmount: number
  workerShare: number
  ownerShare: number
  platformFee: number
  alreadyPaid: boolean
  disbursing?: boolean
  onDisburse: (contractId: string, note: string) => Promise<void>
}

export default function PaymentCard({
  contractId,
  ownerName,
  workerName,
  daysLogged,
  hoursThisWeek,
  hourlyRate,
  grossAmount,
  workerShare,
  ownerShare,
  platformFee,
  alreadyPaid,
  disbursing,
  onDisburse,
}: PaymentCardProps) {
  const [note, setNote] = useState('')

  return (
    <div
      className={`bg-surface rounded-xl border overflow-hidden transition-colors ${
        alreadyPaid ? 'border-green-200' : 'border-border-faint'
      }`}
    >
      <div className="px-5 py-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <MatchPair ownerName={ownerName} workerName={workerName} />
            <p className="text-xs text-foreground-subtle mt-1">
              {daysLogged} day{daysLogged !== 1 ? 's' : ''} logged
              · {hoursThisWeek.toFixed(1)} hrs
              · ${hourlyRate}/hr
            </p>
          </div>
          {alreadyPaid ? (
            <div className="flex items-center gap-1.5 text-green-600 text-sm font-medium">
              <span>✓</span> Paid
            </div>
          ) : (
            <StatusBadge status="pending" />
          )}
        </div>

        {/* Earnings breakdown */}
        <div className="mb-4">
          <EarningsBreakdown
            gross={grossAmount}
            workerShare={workerShare}
            ownerShare={ownerShare}
            platformFee={platformFee}
          />
        </div>

        {/* Disburse action */}
        {!alreadyPaid && (
          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Optional note (e.g. bank transfer ref)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={disbursing}
              className="flex-1 border border-border rounded-lg px-3.5 py-2 text-sm text-foreground placeholder:text-foreground-placeholder focus:outline-none focus:border-foreground-subtle transition-colors disabled:opacity-50"
            />
            <button
              onClick={() => onDisburse(contractId, note)}
              disabled={disbursing || grossAmount === 0}
              className="bg-foreground text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-foreground-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              {disbursing ? 'Processing…' : grossAmount === 0 ? 'No hours logged' : 'Disburse'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}