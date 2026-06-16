import type { ReactNode } from 'react'

interface PageShellProps {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
}

export default function PageShell({ title, description, action, children }: PageShellProps) {
  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-syne font-bold text-[22px] text-foreground tracking-tight">{title}</h1>
          {description && (
            <p className="text-sm text-foreground-muted mt-1 font-light">{description}</p>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>

      {children}
    </div>
  )
}