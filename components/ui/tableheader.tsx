interface TableHeaderProps {
  columns: { label: string; span?: number }[]
}

export default function TableHeader({ columns }: TableHeaderProps) {
  return (
    <div className={`px-5 py-2.5 grid gap-4 text-xs text-foreground-subtle uppercase tracking-wide`}
      style={{ gridTemplateColumns: columns.map((c) => c.span ? `${c.span}fr` : '1fr').join(' ') }}
    >
      {columns.map((col) => (
        <span key={col.label}>{col.label}</span>
      ))}
    </div>
  )
}