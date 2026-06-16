interface MatchPairProps {
  ownerName: string
  workerName: string
  ownerCountry?: string
  workerCountry?: string
}

export default function MatchPair({
  ownerName,
  workerName,
  ownerCountry,
  workerCountry,
}: MatchPairProps) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="text-xs bg-blue-50 text-blue-700 rounded px-2 py-0.5">
          Owner: {ownerName}
        </span>
        <span className="text-foreground-subtle text-xs">↔</span>
        <span className="text-xs bg-teal-50 text-teal-700 rounded px-2 py-0.5">
          Worker: {workerName}
        </span>
      </div>
      {(ownerCountry || workerCountry) && (
        <p className="text-xs text-foreground-subtle mt-1">
          {ownerCountry} → {workerCountry}
        </p>
      )}
    </div>
  )
}