import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks'
import { getDashboardPathForRole } from '@/utils'

/**
 * Prevents authenticated users from accessing public auth pages (login, signup, role-select).
 */
export function GuestOnlyRoute() {
  const { isAuthenticated, user } = useAuth()

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />
  }

  return <Outlet />
}
