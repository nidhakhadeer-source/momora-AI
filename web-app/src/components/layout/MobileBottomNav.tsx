import { NavLink } from 'react-router-dom'
import { getMobileTabsForRole } from '@/routes/navigation'
import type { UserRole } from '@/types'
import { cn } from '@/utils'

export function MobileBottomNav({ role }: { role: UserRole }) {
  const tabs = getMobileTabsForRole(role)

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed right-0 bottom-0 left-0 z-30 border-t border-momora-border-subtle bg-white/95 px-2 py-1.5 backdrop-blur lg:hidden dark:border-[#2e2536] dark:bg-[#1a1620]/95"
    >
      <ul className="mx-auto flex max-w-md items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <li key={tab.path}>
              <NavLink
                to={tab.path}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] transition-colors',
                    isActive
                      ? 'font-bold text-momora-purple dark:text-[#d4b3dc]'
                      : 'font-medium text-momora-muted dark:text-[#a69cad]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'flex h-7 w-11 items-center justify-center rounded-full transition-colors',
                        isActive && 'bg-momora-lavender-bg dark:bg-[#3b2745]',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{tab.mobileLabel ?? tab.label}</span>
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
