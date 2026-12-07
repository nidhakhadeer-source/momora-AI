import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks'
import type { UserRole } from '@/types'
import { getDashboardPathForRole } from '@/utils'

interface ProtectedRouteProps {
  allowedRoles?: UserRole[]
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, user } = useAuth()

  if (!isAuthenticated || !user) {
    return <Navigate to="/role-select" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />
  }

  return <Outlet />
}
