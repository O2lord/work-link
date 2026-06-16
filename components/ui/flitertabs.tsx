interface Tab<T extends string> {
  value: T
  label: string
}

interface FilterTabsProps<T extends string> {
  tabs: Tab<T>[]
  active: T
  onChange: (value: T) => void
}

export default function FilterTabs<T extends string>({
  tabs,
  active,
  onChange,
}: FilterTabsProps<T>) {
  return (
    <div className="flex gap-1 bg-surface-muted rounded-lg p-1 w-fit">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          onClick={() => onChange(tab.value)}
          className={`px-4 py-1.5 rounded-md text-sm transition-colors ${
            active === tab.value
              ? 'bg-surface text-foreground shadow-sm font-medium'
              : 'text-foreground-subtle hover:text-foreground-muted'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}