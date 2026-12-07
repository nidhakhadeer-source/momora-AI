import { createContext } from 'react'
import type { AuthSession, AuthUser } from '@/types'

export interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  isAuthenticated: boolean
  sessionExpiredMessage: string | null
  consumeSessionExpiredMessage: () => string | null
  setSession: (session: AuthSession) => void
  updateUser: (patch: Partial<AuthUser>) => void
  clearSession: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
