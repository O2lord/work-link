interface EarningsBreakdownProps {
  gross: number
  workerShare: number
  ownerShare: number
  platformFee: number
  workerPct?: number
  ownerPct?: number
  platformPct?: number
}

export default function EarningsBreakdown({
  gross,
  workerShare,
  ownerShare,
  platformFee,
  workerPct = 30,
  ownerPct = 40,
  platformPct = 30,
}: EarningsBreakdownProps) {
  return (
    <div className="grid grid-cols-4 gap-3 bg-surface-muted rounded-lg px-4 py-3 text-xs">
      <div>
        <p className="text-foreground-subtle mb-0.5">Gross</p>
        <p className="font-semibold text-foreground">${gross.toFixed(2)}</p>
      </div>
      <div>
        <p className="text-foreground-subtle mb-0.5">Worker ({workerPct}%)</p>
        <p className="font-semibold text-teal-700">${workerShare.toFixed(2)}</p>
      </div>
      <div>
        <p className="text-foreground-subtle mb-0.5">Owner ({ownerPct}%)</p>
        <p className="font-semibold text-blue-700">${ownerShare.toFixed(2)}</p>
      </div>
      <div>
        <p className="text-foreground-subtle mb-0.5">Platform ({platformPct}%)</p>
        <p className="font-semibold text-foreground-muted">${platformFee.toFixed(2)}</p>
      </div>
    </div>
  )
}