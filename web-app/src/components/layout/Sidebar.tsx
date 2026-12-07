import { ChevronLeft, ChevronRight, LogOut, X } from 'lucide-react'
import { NavLink, Link } from 'react-router-dom'
import { Avatar, Badge, BrandMark } from '@/components'
import { ROLE_NAVIGATION } from '@/routes/navigation'
import type { AuthUser } from '@/types'
import { cn } from '@/utils'

interface SidebarProps {
  user: AuthUser
  collapsed: boolean
  mobileOpen: boolean
  onToggleCollapse: () => void
  onCloseMobile: () => void
  onLogoutClick: () => void
}

const roleBadgeTone = {
  patient: 'rose',
  doctor: 'blue',
  admin: 'amber',
} as const

export function Sidebar({
  user,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onLogoutClick,
}: SidebarProps) {
  const groups = ROLE_NAVIGATION[user.role]

  const renderNavContent = (isMobileDrawer: boolean) => {
    const isCollapsed = !isMobileDrawer && collapsed

    return (
      <div className="flex h-full flex-col justify-between bg-white dark:bg-[#1a1620]">
        <div>
          <div
            className={cn(
              'flex h-16 items-center border-b border-momora-border-subtle px-4 dark:border-[#2e2536]',
              isCollapsed ? 'justify-center' : 'justify-between',
            )}
          >
            <BrandMark compact={isCollapsed} />
            {isMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation"
                className="rounded-xl p-1.5 text-momora-muted transition hover:bg-momora-surface-subtle dark:text-[#b5acb9] dark:hover:bg-[#28212f]"
              >
                <X className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden h-7 w-7 items-center justify-center rounded-lg border border-momora-border-subtle text-momora-muted transition hover:bg-momora-surface-subtle hover:text-momora-purple-text lg:inline-flex dark:border-[#3d3245] dark:text-[#b5acb9] dark:hover:bg-[#28212f]"
              >
                {collapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {!isCollapsed && (
            <div className="px-4 pt-4 pb-1">
              <Badge tone={roleBadgeTone[user.role]} dot className="capitalize">
                {user.role} Portal
              </Badge>
            </div>
          )}

          <nav
            aria-label="Primary sidebar navigation"
            className="max-h-[calc(100vh-11rem)] space-y-5 overflow-y-auto px-3 py-4"
          >
            {groups.map((group) => (
              <div key={group.title}>
                {!isCollapsed && (
                  <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-momora-muted dark:text-[#8d8296]">
                    {group.title}
                  </p>
                )}
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    return (
                      <li key={item.path}>
                        <NavLink
                          to={item.path}
                          onClick={isMobileDrawer ? onCloseMobile : undefined}
                          title={isCollapsed ? item.label : undefined}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors duration-150',
                              isCollapsed && 'justify-center px-2',
                              isActive
                                ? 'bg-momora-lavender-bg font-semibold text-momora-purple-dark dark:bg-[#3b2745] dark:text-[#f1e7f5]'
                                : 'text-momora-subtitle hover:bg-momora-surface-subtle hover:text-momora-purple-text dark:text-[#c7bccd] dark:hover:bg-[#28212f] dark:hover:text-white',
                            )
                          }
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {!isCollapsed && <span className="truncate">{item.label}</span>}
                        </NavLink>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-momora-border-subtle p-3 dark:border-[#2e2536]">
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-2xl bg-momora-surface-subtle p-2.5 dark:bg-[#241e2c]',
              isCollapsed && 'flex-col justify-center gap-2',
            )}
          >
            <Link
              to={`/${user.role}/profile`}
              onClick={isMobileDrawer ? onCloseMobile : undefined}
              title="View profile"
              className={cn(
                'flex min-w-0 flex-1 items-center gap-3 rounded-xl transition hover:opacity-85',
                isCollapsed && 'flex-none justify-center',
              )}
            >
              <Avatar
                src={user.profile_photo}
                name={user.name}
                size="sm"
                tone={roleBadgeTone[user.role]}
              />
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-momora-purple-text dark:text-[#ede7ef]">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-momora-muted dark:text-[#a69cad]">
                    {user.email}
                  </p>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={onLogoutClick}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-momora-muted transition hover:bg-white hover:text-[#b71c1c] dark:text-[#b5acb9] dark:hover:bg-[#31283c] dark:hover:text-[#f87171]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-momora-border-subtle transition-[width] duration-200 lg:block dark:border-[#2e2536]',
          collapsed ? 'w-[76px]' : 'w-[264px]',
        )}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile & Tablet slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="animate-fade-in fixed inset-0 bg-[#141218]/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="animate-drawer-in relative z-10 h-full w-72 border-r border-momora-border-subtle shadow-2xl dark:border-[#2e2536]">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
