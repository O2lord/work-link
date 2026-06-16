interface EmptyStateProps {
  message: string
}

export default function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="text-sm text-foreground-subtle font-light">{message}</p>
    </div>
  )
}