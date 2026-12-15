import type { AuthSession, UserRole } from '@/types'

const TOKEN_KEY = 'momora_auth_token'
const EXPIRES_AT_KEY = 'momora_token_expires_at'
const USER_KEY = 'momora_auth_user'
const THEME_KEY = 'momora_theme_mode'
const ONBOARDING_KEY = 'momora_onboarding_completed'

export type ThemeMode = 'light' | 'dark'

export function isTokenExpired(expiresAt?: string | null): boolean {
  if (!expiresAt || !expiresAt.trim()) return false
  const parsed = Date.parse(expiresAt.trim())
  if (Number.isNaN(parsed)) return false
  return Date.now() >= parsed
}

export const storage = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY)
  },

  setSession(session: AuthSession): void {
    localStorage.setItem(TOKEN_KEY, session.token)
    if (session.expiresAt) {
      localStorage.setItem(EXPIRES_AT_KEY, session.expiresAt)
    } else {
      localStorage.removeItem(EXPIRES_AT_KEY)
    }
    localStorage.setItem(USER_KEY, JSON.stringify(session.user))
    localStorage.setItem(ONBOARDING_KEY, 'true')
  },

  getSession(): AuthSession | null {
    const token = localStorage.getItem(TOKEN_KEY)
    const rawUser = localStorage.getItem(USER_KEY)
    if (!token || !rawUser) return null

    try {
      const user = JSON.parse(rawUser) as AuthSession['user']
      const expiresAt = localStorage.getItem(EXPIRES_AT_KEY)
      if (!user || !user.id || !user.role) return null
      return { token, expiresAt, user }
    } catch {
      return null
    }
  },

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EXPIRES_AT_KEY)
    localStorage.removeItem(USER_KEY)
  },

  isOnboardingCompleted(): boolean {
    return localStorage.getItem(ONBOARDING_KEY) === 'true'
  },

  setOnboardingCompleted(completed: boolean): void {
    localStorage.setItem(ONBOARDING_KEY, completed ? 'true' : 'false')
  },

  getTheme(): ThemeMode {
    const stored = localStorage.getItem(THEME_KEY)
    return stored === 'dark' ? 'dark' : 'light'
  },

  setTheme(mode: ThemeMode): void {
    localStorage.setItem(THEME_KEY, mode)
  },
}

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case 'patient':
      return '/patient/dashboard'
    case 'doctor':
      return '/doctor/dashboard'
    case 'admin':
      return '/admin/dashboard'
  }
}
