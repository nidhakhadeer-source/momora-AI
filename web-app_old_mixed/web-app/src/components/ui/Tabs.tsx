import { cn } from '@/utils'

export interface TabOption {
  id: string
  label: string
  count?: number
}

export interface TabsProps {
  tabs: TabOption[]
  activeId: string
  onChange: (id: string) => void
  className?: string
}

export function Tabs({ tabs, activeId, onChange, className }: TabsProps) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-2xl border border-momora-border-subtle bg-momora-surface-subtle p-1 dark:border-[#3d3245] dark:bg-[#28212f]',
        className,
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all duration-150',
              isActive
                ? 'bg-white text-momora-purple-dark shadow-xs dark:bg-[#1f1a24] dark:text-[#ede7ef]'
                : 'text-momora-muted hover:text-momora-purple-text dark:text-[#b5acb9] dark:hover:text-white',
            )}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                  isActive
                    ? 'bg-momora-lavender-bg text-momora-purple-dark dark:bg-[#3b2745] dark:text-[#f1e7f5]'
                    : 'bg-black/5 text-momora-muted dark:bg-white/10 dark:text-[#b5acb9]',
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
