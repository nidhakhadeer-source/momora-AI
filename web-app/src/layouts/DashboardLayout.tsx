import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ConfirmDialog, RouteSuspense } from '@/components'
import { MobileBottomNav } from '@/components/layout/MobileBottomNav'
import { Navbar } from '@/components/layout/Navbar'
import { Sidebar } from '@/components/layout/Sidebar'
import { useAuth, useToast } from '@/hooks'
import { getPageTitleForPath } from '@/routes/navigation'
import { authService, messagingService } from '@/services'

export function DashboardLayout() {
  const { user, clearSession } = useAuth()
  const { showToast } = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const userId = user?.id ?? null

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showLogoutDialog, setShowLogoutDialog] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    let active = true

    const syncUnreadCount = (event?: Event) => {
      const custom = event as CustomEvent<{ unreadCount?: number }> | undefined
      if (typeof custom?.detail?.unreadCount === 'number') {
        setUnreadCount(custom.detail.unreadCount)
        return
      }

      messagingService
        .getNotifications(true)
        .then((res) => {
          if (active && !controller.signal.aborted && res.success && Array.isArray(res.data)) {
            setUnreadCount(res.data.length)
          }
        })
        .catch(() => {
          // Ignore silent badge refresh failures
        })
    }

    syncUnreadCount()
    window.addEventListener('momora:notifications-updated', syncUnreadCount)
    return () => {
      active = false
      controller.abort()
      window.removeEventListener('momora:notifications-updated', syncUnreadCount)
    }
  }, [userId])

  if (!user) return null

  const pageTitle = getPageTitleForPath(user.role, location.pathname)

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true)
    try {
      await authService.logout()
    } catch {
      // Clear local session regardless of network error
    } finally {
      clearSession()
      setIsLoggingOut(false)
      setShowLogoutDialog(false)
      showToast({
        tone: 'info',
        title: 'Signed out',
        description: 'Your Momora AI session has ended.',
      })
      navigate('/role-select', { replace: true })
    }
  }

  return (
    <div className="flex min-h-screen bg-[#faf8fc] dark:bg-[#141218]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-momora-purple focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Sidebar
        user={user}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogoutClick={() => setShowLogoutDialog(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          user={user}
          title={pageTitle}
          unreadCount={unreadCount}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 focus:outline-none sm:px-6 lg:px-8 lg:pb-10"
        >
          <div key={location.pathname} className="animate-fade-in">
            <RouteSuspense>
              <Outlet />
            </RouteSuspense>
          </div>
        </main>
      </div>

      <MobileBottomNav role={user.role} />

      <ConfirmDialog
        isOpen={showLogoutDialog}
        onClose={() => setShowLogoutDialog(false)}
        onConfirm={() => void handleConfirmLogout()}
        title="Sign out of Momora AI?"
        description="You will need to sign in again with your role credentials to access your clinical dashboard."
        confirmLabel="Sign out"
        isLoading={isLoggingOut}
      />
    </div>
  )
}
