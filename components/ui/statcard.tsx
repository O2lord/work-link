interface StatCardProps {
  label: string
  value: string | number
  sub?: string
}

export default function StatCard({ label, value, sub }: StatCardProps) {
  return (
    <div className="bg-surface border border-border-faint rounded-xl px-5 py-4">
      <p className="text-xs text-foreground-subtle uppercase tracking-wide font-medium mb-1.5">
        {label}
      </p>
      <p className="font-syne font-bold text-[26px] text-foreground leading-none mb-1">
        {value}
      </p>
      {sub && (
        <p className="text-xs text-foreground-muted font-light">{sub}</p>
      )}
    </div>
  )
}