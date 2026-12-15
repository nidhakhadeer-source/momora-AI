import { Bell, Menu, Moon, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components'
import { useTheme } from '@/hooks'
import type { AuthUser } from '@/types'

interface NavbarProps {
  user: AuthUser
  title: string
  unreadCount?: number
  onOpenMobileMenu: () => void
}

export function Navbar({ user, title, unreadCount = 0, onOpenMobileMenu }: NavbarProps) {
  const { isDark, toggleTheme } = useTheme()
  const notificationsPath = `/${user.role}/notifications`
  const profilePath = `/${user.role}/profile`

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-momora-border-subtle bg-white/95 px-4 backdrop-blur sm:px-6 dark:border-[#2e2536] dark:bg-[#1a1620]/95">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-momora-border-subtle text-momora-purple-text transition hover:bg-momora-surface-subtle lg:hidden dark:border-[#3d3245] dark:text-[#ede7ef] dark:hover:bg-[#28212f]"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <h2 className="text-base font-bold tracking-tight text-momora-purple-text sm:text-lg dark:text-[#ede7ef]">
            {title}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-momora-border-subtle bg-white text-momora-purple transition hover:bg-momora-lavender-bg/60 dark:border-[#3d3245] dark:bg-[#231d2b] dark:text-[#d4b3dc] dark:hover:bg-[#31273c]"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <Link
          to={notificationsPath}
          aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-momora-border-subtle bg-white text-momora-purple transition hover:bg-momora-lavender-bg/60 dark:border-[#3d3245] dark:bg-[#231d2b] dark:text-[#d4b3dc] dark:hover:bg-[#31273c]"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c04b76] px-1 text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        <Link
          to={profilePath}
          className="inline-flex items-center gap-2.5 rounded-full border border-momora-border-subtle bg-momora-surface-subtle/70 py-1 pr-3 pl-1 transition hover:border-momora-purple/40 dark:border-[#3d3245] dark:bg-[#241e2c]"
        >
          <Avatar src={user.profile_photo} name={user.name} size="sm" />
          <span className="hidden text-xs font-semibold text-momora-purple-text sm:inline dark:text-[#ede7ef]">
            {user.name}
          </span>
        </Link>
      </div>
    </header>
  )
}
