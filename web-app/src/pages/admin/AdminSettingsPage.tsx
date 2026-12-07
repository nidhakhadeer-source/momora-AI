import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  History,
  KeyRound,
  Laptop,
  RefreshCw,
  ShieldCheck,
  Timer,
  Trash2,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DashboardSkeleton,
  EmptyState,
  ErrorBanner,
  Input,
  PageHeader,
} from '@/components'
import { useToast } from '@/hooks'
import { adminService } from '@/services'
import type { AdminAuditEvent, AdminSessionItem, AdminSettingsData } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

const TIMEOUT_CHOICES: (5 | 15 | 30 | 60)[] = [5, 15, 30, 60]

export function AdminSettingsPage() {
  const { showToast } = useToast()

  const [settings, setSettings] = useState<AdminSettingsData | null>(null)
  const [timeoutMinutes, setTimeoutMinutes] = useState<number>(30)
  const [sessions, setSessions] = useState<AdminSessionItem[]>([])
  const [auditEvents, setAuditEvents] = useState<AdminAuditEvent[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const [isUpdatingTimeout, setIsUpdatingTimeout] = useState(false)
  const [revokeTarget, setRevokeTarget] = useState<AdminSessionItem | null>(null)
  const [isRevoking, setIsRevoking] = useState(false)

  const fetchAll = useCallback(async () => {
    const [settingsRes, timeoutRes, sessionsRes, auditRes] = await Promise.allSettled([
      adminService.getSettings(),
      adminService.getSessionTimeout(),
      adminService.getSessions(),
      adminService.getAuditTrail(),
    ])
    return { settingsRes, timeoutRes, sessionsRes, auditRes }
  }, [])

  const applyResults = useCallback(
    ({
      settingsRes,
      timeoutRes,
      sessionsRes,
      auditRes,
    }: Awaited<ReturnType<typeof fetchAll>>) => {
      if (settingsRes.status === 'fulfilled' && settingsRes.value.success && settingsRes.value.data) {
        setSettings(settingsRes.value.data)
        const sTimeout =
          settingsRes.value.data.sessionTimeoutMinutes ??
          settingsRes.value.data.session_timeout_minutes
        if (sTimeout) setTimeoutMinutes(sTimeout)
      }
      if (timeoutRes.status === 'fulfilled' && timeoutRes.value.success && timeoutRes.value.data) {
        setTimeoutMinutes(timeoutRes.value.data.session_timeout_minutes)
      }
      if (sessionsRes.status === 'fulfilled' && sessionsRes.value.success && Array.isArray(sessionsRes.value.data)) {
        setSessions(sessionsRes.value.data)
      }
      if (auditRes.status === 'fulfilled' && auditRes.value.success && Array.isArray(auditRes.value.data)) {
        setAuditEvents(auditRes.value.data)
      }
      if (settingsRes.status === 'rejected') {
        setErrorMessage(getErrorMessage(settingsRes.reason, 'Unable to load admin settings.'))
      } else {
        setErrorMessage(null)
      }
    },
    [],
  )

  const reloadAll = useCallback(
    async (background = true) => {
      if (background) setIsRefreshing(true)
      else setIsLoading(true)
      try {
        const res = await fetchAll()
        applyResults(res)
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [fetchAll, applyResults],
  )

  useEffect(() => {
    let active = true
    fetchAll()
      .then((res) => {
        if (!active) return
        applyResults(res)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchAll, applyResults])

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault()
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('All password fields are required.')
      return
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.')
      return
    }

    setPasswordError(null)
    setIsChangingPassword(true)
    try {
      const response = await adminService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      })
      if (response.success) {
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        await reloadAll(true)
        showToast({
          tone: 'success',
          title: 'Password updated',
          description: 'Your administrator password has been rotated.',
        })
      } else {
        setPasswordError(response.message || 'Could not change password.')
      }
    } catch (error) {
      setPasswordError(getErrorMessage(error, 'Failed to change password.'))
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleSelectTimeout = async (minutes: 5 | 15 | 30 | 60) => {
    setIsUpdatingTimeout(true)
    try {
      const response = await adminService.setSessionTimeout(minutes)
      if (response.success) {
        setTimeoutMinutes(minutes)
        showToast({
          tone: 'success',
          title: 'Session timeout updated',
          description: `Inactivity timeout set to ${minutes} minutes.`,
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Update failed',
          description: response.message || 'Unable to update session timeout.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Update failed',
        description: getErrorMessage(error, 'Failed to update session timeout.'),
      })
    } finally {
      setIsUpdatingTimeout(false)
    }
  }

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return
    setIsRevoking(true)
    try {
      const response = await adminService.revokeSession(revokeTarget.id)
      if (response.success) {
        setRevokeTarget(null)
        await reloadAll(true)
        showToast({
          tone: 'info',
          title: 'Session revoked',
          description: 'The selected login session has been terminated.',
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Revoke failed',
          description: response.message || 'Could not revoke session.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Revoke failed',
        description: getErrorMessage(error, 'Unable to revoke session.'),
      })
    } finally {
      setIsRevoking(false)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System Security"
        title="Admin Settings & Security"
        subtitle="Rotate administrator password, configure session inactivity timeout, inspect active logins, and view audit logs."
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
            onClick={() => void reloadAll(true)}
            disabled={isRefreshing}
          >
            Refresh
          </Button>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void reloadAll(true)} />
      )}

      {/* System Summary Strip */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {settings?.adminName || 'Administrator'} ({settings?.adminEmailText || '--'})
              </p>
              <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                {sanitizeDisplayText(settings?.passwordLastUpdatedText)} ·{' '}
                {sanitizeDisplayText(settings?.activeSessionsText)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge tone={settings?.isMfaEnabled ? 'mint' : 'neutral'}>
              {settings?.mfaStatusText || 'Security Policy Active'}
            </Badge>
            {settings?.appVersionText && (
              <Badge tone="purple">{sanitizeDisplayText(settings.appVersionText)}</Badge>
            )}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Password Rotation */}
        <Card>
          <CardHeader
            title="Change Password"
            subtitle="Minimum 8 characters required"
            action={<KeyRound className="h-5 w-5 text-momora-purple dark:text-[#d4b3dc]" />}
          />
          <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-4">
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <Input
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            {passwordError && <ErrorBanner message={passwordError} />}
            <Button type="submit" isLoading={isChangingPassword}>
              Update Admin Password
            </Button>
          </form>
        </Card>

        {/* Session Timeout & Active Sessions */}
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Session Timeout Policy"
              subtitle={sanitizeDisplayText(settings?.sessionTimeoutText, 'Choose inactivity window')}
              action={<Timer className="h-5 w-5 text-momora-purple dark:text-[#d4b3dc]" />}
            />
            <div className="grid grid-cols-4 gap-2">
              {TIMEOUT_CHOICES.map((mins) => (
                <Button
                  key={mins}
                  type="button"
                  size="sm"
                  disabled={isUpdatingTimeout}
                  variant={timeoutMinutes === mins ? 'primary' : 'secondary'}
                  onClick={() => void handleSelectTimeout(mins)}
                >
                  {mins} min
                </Button>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Active Sessions"
              subtitle="Revoke unrecognized tokens immediately"
              action={<Badge tone="purple">{sessions.length} active</Badge>}
            />
            {sessions.length === 0 ? (
              <EmptyState
                icon={<Laptop className="h-5 w-5" />}
                title="No active sessions returned"
                description="Active browser and mobile tokens appear here."
              />
            ) : (
              <div className="space-y-2.5">
                {sessions.map((sess) => (
                  <div
                    key={sess.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-momora-border-subtle p-3 dark:border-[#342a3d]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-xs font-bold text-momora-purple-text dark:text-[#ede7ef]">
                          {sess.device_info || `Session #${sess.id}`}
                        </p>
                        {sess.is_current && <Badge tone="mint">Current</Badge>}
                      </div>
                      <p className="text-[11px] text-momora-muted dark:text-[#9c8ea7]">
                        Created: {sess.created_at} · Expires: {sess.expires_at}
                      </p>
                    </div>

                    {!sess.is_current && (
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Revoke session ${sess.id}`}
                        onClick={() => setRevokeTarget(sess)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#b71c1c] dark:text-[#f87171]" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Audit Trail */}
      <Card>
        <CardHeader
          title="Security & Activity Audit Trail"
          subtitle="Recent administrative and authentication actions logged by the server"
          action={<History className="h-5 w-5 text-momora-purple dark:text-[#d4b3dc]" />}
        />

        {auditEvents.length === 0 ? (
          <EmptyState
            icon={<History className="h-5 w-5" />}
            title="No audit events yet"
            description="Administrative directory and security actions will appear here."
          />
        ) : (
          <div className="divide-y divide-momora-border-subtle dark:divide-[#2e2536]">
            {auditEvents.map((ev, idx) => (
              <div
                key={`${ev.time}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-1 last:pb-1"
              >
                <p className="text-xs font-medium text-momora-purple-text dark:text-[#ede7ef]">
                  {sanitizeDisplayText(ev.description)}
                </p>
                <div className="flex items-center gap-2">
                  {ev.type && <Badge tone="neutral">{ev.type}</Badge>}
                  <span className="text-[11px] text-momora-muted dark:text-[#9c8ea7]">{ev.time}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={() => void handleConfirmRevoke()}
        title="Revoke active session?"
        description={
          revokeTarget
            ? `Session #${revokeTarget.id} (${revokeTarget.device_info || 'Device'}) will be signed out immediately.`
            : ''
        }
        confirmLabel="Revoke Session"
        isLoading={isRevoking}
      />
    </div>
  )
}
