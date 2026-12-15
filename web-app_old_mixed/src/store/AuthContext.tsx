import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { SESSION_EXPIRED_EVENT } from '@/services'
import type { AuthSession, AuthUser } from '@/types'
import { isTokenExpired, storage } from '@/utils'
import { AuthContext, type AuthContextValue } from './authContext'

function readInitialAuthState(): {
  session: AuthSession | null
  expiredMessage: string | null
} {
  const saved = storage.getSession()
  if (!saved) {
    return { session: null, expiredMessage: null }
  }
  if (isTokenExpired(saved.expiresAt)) {
    storage.clearSession()
    return {
      session: null,
      expiredMessage: 'Your session has expired. Please log in again.',
    }
  }
  return { session: saved, expiredMessage: null }
}

const MAX_TIMEOUT_MS = 2147483647

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(readInitialAuthState)
  const [session, setSessionState] = useState<AuthSession | null>(initial.session)
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState<string | null>(
    initial.expiredMessage,
  )

  const setSession = useCallback((nextSession: AuthSession) => {
    storage.setSession(nextSession)
    setSessionState(nextSession)
    setSessionExpiredMessage(null)
  }, [])

  const updateUser = useCallback((patch: Partial<AuthUser>) => {
    setSessionState((prev) => {
      if (!prev) return prev
      const nextSession: AuthSession = {
        ...prev,
        user: {
          ...prev.user,
          ...patch,
        },
      }
      storage.setSession(nextSession)
      return nextSession
    })
  }, [])

  const clearSession = useCallback(() => {
    storage.clearSession()
    setSessionState(null)
  }, [])

  const consumeSessionExpiredMessage = useCallback(() => {
    const msg = sessionExpiredMessage
    setSessionExpiredMessage(null)
    return msg
  }, [sessionExpiredMessage])

  useEffect(() => {
    const handleExpired = (event: Event) => {
      const custom = event as CustomEvent<{ message?: string }>
      setSessionState(null)
      setSessionExpiredMessage(
        custom.detail?.message || 'Your session has expired. Please log in again.',
      )
    }

    const handleCrossTabStorage = (event: StorageEvent) => {
      if (!event.key || event.key === 'momora_auth_token' || event.key === 'momora_auth_user') {
        const nextSaved = storage.getSession()
        if (!nextSaved || isTokenExpired(nextSaved.expiresAt)) {
          setSessionState(null)
        } else {
          setSessionState(nextSaved)
          setSessionExpiredMessage(null)
        }
      }
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired)
    window.addEventListener('storage', handleCrossTabStorage)
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired)
      window.removeEventListener('storage', handleCrossTabStorage)
    }
  }, [])

  useEffect(() => {
    if (!session?.expiresAt) return
    const parsedExpiry = Date.parse(session.expiresAt.trim())
    if (Number.isNaN(parsedExpiry)) return

    const remainingMs = parsedExpiry - Date.now()
    const timer = window.setTimeout(
      () => {
        storage.clearSession()
        setSessionState(null)
        setSessionExpiredMessage('Your session has expired. Please log in again.')
      },
      Math.max(0, Math.min(remainingMs, MAX_TIMEOUT_MS)),
    )

    return () => window.clearTimeout(timer)
  }, [session?.expiresAt])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session?.token && session?.user),
      sessionExpiredMessage,
      consumeSessionExpiredMessage,
      setSession,
      updateUser,
      clearSession,
    }),
    [
      session,
      sessionExpiredMessage,
      consumeSessionExpiredMessage,
      setSession,
      updateUser,
      clearSession,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
