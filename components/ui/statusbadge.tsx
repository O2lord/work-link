interface StatusBadgeProps {
  status: string
}

const variants: Record<string, string> = {
  // Profile statuses
  pending:    'bg-amber-50 text-amber-700 border border-amber-200',
  approved:   'bg-green-50 text-green-700 border border-green-200',
  rejected:   'bg-red-50 text-red-700 border border-red-200',
  suspended:  'bg-zinc-100 text-zinc-500 border border-zinc-200',

  // Match statuses
  active:     'bg-emerald-light text-emerald border border-emerald-light',
  paused:     'bg-amber-50 text-amber-700 border border-amber-200',
  terminated: 'bg-red-50 text-red-700 border border-red-200',

  // Log statuses
  submitted:  'bg-blue-50 text-blue-700 border border-blue-200',
  reviewed:   'bg-green-50 text-green-700 border border-green-200',
  disputed:   'bg-red-50 text-red-700 border border-red-200',

  // Payment statuses
  completed:  'bg-green-50 text-green-700 border border-green-200',
  failed:     'bg-red-50 text-red-700 border border-red-200',
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const cls = variants[status] ?? 'bg-zinc-100 text-zinc-500 border border-zinc-200'
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium capitalize ${cls}`}>
      {status}
    </span>
  )
}