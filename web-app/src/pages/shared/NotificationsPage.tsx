import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCheck,
  CheckCircle2,
  FileText,
  Pill,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorBanner,
  Input,
  PageHeader,
  Tabs,
  type BadgeTone,
} from '@/components'
import { useAuth, useDebouncedValue, useToast } from '@/hooks'
import { messagingService } from '@/services'
import type { NotificationItem, NotificationType, UserRole } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

function getTypeMeta(type: NotificationType): {
  label: string
  tone: BadgeTone
  icon: typeof Bell
} {
  switch (type) {
    case 'APPOINTMENT':
      return { label: 'Appointment', tone: 'purple', icon: Calendar }
    case 'REPORT_REVIEW':
      return { label: 'Report Review', tone: 'rose', icon: FileText }
    case 'WEEKLY_DISCOVERY':
      return { label: 'Weekly Update', tone: 'blue', icon: Sparkles }
    case 'REMINDER':
    default:
      return { label: 'Reminder', tone: 'mint', icon: Pill }
  }
}

function resolveNotificationTarget(item: NotificationItem, role: UserRole): string | null {
  const patientId = item.patientId || item.patient_id
  const target = (item.targetScreen || item.target_screen || '').toLowerCase()

  if (role === 'patient') {
    if (target.includes('appointment') || item.type === 'APPOINTMENT') return '/patient/appointments'
    if (target.includes('report') || item.type === 'REPORT_REVIEW') return '/patient/reports'
    if (target.includes('baby') || item.type === 'WEEKLY_DISCOVERY') return '/patient/baby-development'
    if (target.includes('message') || target.includes('advice')) return '/patient/doctor-advice'
    if (target.includes('prescription')) return '/patient/prescriptions'
    return '/patient/medications'
  }

  if (role === 'doctor') {
    if (patientId && (target.includes('history') || item.type === 'REPORT_REVIEW')) {
      return `/doctor/patients/${encodeURIComponent(patientId)}`
    }
    if (target.includes('message') || target.includes('advice')) return '/doctor/consultations'
    if (target.includes('schedule') || item.type === 'APPOINTMENT') return '/doctor/schedule'
    if (patientId) return `/doctor/patients/${encodeURIComponent(patientId)}`
    return '/doctor/patients'
  }

  if (target.includes('doctor')) return '/admin/doctors'
  if (target.includes('patient')) return '/admin/patients'
  return '/admin/dashboard'
}

export function NotificationsPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [items, setItems] = useState<NotificationItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isMarkingAll, setIsMarkingAll] = useState(false)
  const [markingId, setMarkingId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [statusTab, setStatusTab] = useState<'all' | 'unread'>('all')
  const [typeFilter, setTypeFilter] = useState<'ALL' | NotificationType>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebouncedValue(searchQuery, 200)

  const fetchList = useCallback(async () => {
    const response = await messagingService.getNotifications(false)
    if (response.success && Array.isArray(response.data)) {
      return response.data
    }
    throw new Error(response.message || 'Unable to load notifications.')
  }, [])

  const refreshNotifications = useCallback(
    async (background = true) => {
      if (background) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      setErrorMessage(null)

      try {
        const list = await fetchList()
        setItems(list)
        const nextUnread = list.filter((n) => !(n.isRead || n.is_read)).length
        window.dispatchEvent(
          new CustomEvent('momora:notifications-updated', { detail: { unreadCount: nextUnread } }),
        )
      } catch (error) {
        setErrorMessage(getErrorMessage(error, 'Failed to fetch notifications.'))
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [fetchList],
  )

  useEffect(() => {
    let active = true
    fetchList()
      .then((list) => {
        if (!active) return
        setItems(list)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch notifications.'))
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [fetchList])

  const handleMarkSingleRead = async (item: NotificationItem) => {
    if (!user) return
    const isAlreadyRead = Boolean(item.isRead || item.is_read)
    if (isAlreadyRead) return

    setMarkingId(item.id)
    try {
      const response = await messagingService.markNotificationRead(user.id, Number(item.id))
      if (response.success) {
        setItems((prev) => {
          const next = prev.map((n) =>
            n.id === item.id ? { ...n, isRead: true, is_read: true, isNew: false } : n,
          )
          const nextUnread = next.filter((n) => !(n.isRead || n.is_read)).length
          window.dispatchEvent(
            new CustomEvent('momora:notifications-updated', {
              detail: { unreadCount: nextUnread },
            }),
          )
          return next
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Could not update notification',
          description: response.message || 'Please try again.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Update failed',
        description: getErrorMessage(error, 'Unable to mark notification as read.'),
      })
    } finally {
      setMarkingId(null)
    }
  }

  const handleMarkAllRead = async () => {
    if (!user) return
    setIsMarkingAll(true)
    try {
      const response = await messagingService.markAllNotificationsRead(user.id)
      if (response.success) {
        setItems((prev) =>
          prev.map((n) => ({ ...n, isRead: true, is_read: true, isNew: false, is_new: false })),
        )
        window.dispatchEvent(
          new CustomEvent('momora:notifications-updated', { detail: { unreadCount: 0 } }),
        )
        showToast({
          tone: 'success',
          title: 'All notifications marked read',
          description: 'Your notification inbox is now up to date.',
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Action failed',
          description: response.message || 'Unable to mark notifications read.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Action failed',
        description: getErrorMessage(error, 'Unable to mark all notifications as read.'),
      })
    } finally {
      setIsMarkingAll(false)
    }
  }

  const handleOpenNotification = async (item: NotificationItem) => {
    if (!user) return
    const isRead = Boolean(item.isRead || item.is_read)
    if (!isRead) {
      await handleMarkSingleRead(item)
    }
    const targetPath = resolveNotificationTarget(item, user.role)
    if (targetPath) {
      navigate(targetPath)
    }
  }

  const unreadCount = useMemo(
    () => items.filter((item) => !(item.isRead || item.is_read)).length,
    [items],
  )

  const filteredItems = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase()
    return items.filter((item) => {
      const isRead = Boolean(item.isRead || item.is_read)
      if (statusTab === 'unread' && isRead) return false
      if (typeFilter !== 'ALL' && item.type !== typeFilter) return false
      if (query) {
        const haystack = [item.title, item.subtitle, item.detailText, item.detail_text]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }
      return true
    })
  }, [items, statusTab, typeFilter, debouncedSearch])

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Notifications"
        subtitle="Real-time alerts for appointments, medication schedules, report reviews, and messages."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
              onClick={() => void refreshNotifications(true)}
              disabled={isRefreshing}
            >
              Refresh
            </Button>
            <Button
              size="sm"
              leftIcon={<CheckCheck className="h-4 w-4" />}
              isLoading={isMarkingAll}
              disabled={unreadCount === 0}
              onClick={() => void handleMarkAllRead()}
            >
              Mark all read ({unreadCount})
            </Button>
          </>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshNotifications(true)} />
      )}

      <Card className="space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            tabs={[
              { id: 'all', label: 'All', count: items.length },
              { id: 'unread', label: 'Unread', count: unreadCount },
            ]}
            activeId={statusTab}
            onChange={(id) => setStatusTab(id as 'all' | 'unread')}
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="w-full sm:w-64">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notifications..."
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'APPOINTMENT', 'REMINDER', 'REPORT_REVIEW', 'WEEKLY_DISCOVERY'] as const).map(
                (type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setTypeFilter(type)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-semibold transition',
                      typeFilter === type
                        ? 'border-momora-purple bg-momora-purple text-white dark:border-[#d4b3dc] dark:bg-[#d4b3dc] dark:text-[#1f1a24]'
                        : 'border-momora-border-subtle bg-white text-momora-muted hover:text-momora-purple-text dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#b4a7be]',
                    )}
                  >
                    {type === 'ALL'
                      ? 'All types'
                      : type === 'APPOINTMENT'
                        ? 'Appointments'
                        : type === 'REPORT_REVIEW'
                          ? 'Reports'
                          : type === 'WEEKLY_DISCOVERY'
                            ? 'Weekly'
                            : 'Reminders'}
                  </button>
                ),
              )}
            </div>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-5 w-5" />}
            title={
              statusTab === 'unread' ? 'No unread notifications' : 'No notifications found'
            }
            description={
              searchQuery || typeFilter !== 'ALL'
                ? 'Try clearing your search filter or selecting a different notification category.'
                : 'New updates from your care team and schedule will appear here.'
            }
          />
        ) : (
          <div className="divide-y divide-momora-border-subtle dark:divide-[#2e2536]">
            {filteredItems.map((item) => {
              const isRead = Boolean(item.isRead || item.is_read)
              const meta = getTypeMeta(item.type)
              const Icon = meta.icon
              const detail = sanitizeDisplayText(item.detailText || item.detail_text)
              const subtitle = sanitizeDisplayText(item.subtitle)

              return (
                <div
                  key={item.id}
                  className={cn(
                    'flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-start sm:justify-between',
                    !isRead && 'rounded-xl bg-momora-lavender-bg/25 px-3 dark:bg-[#2a2033]/50',
                  )}
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div
                      className={cn(
                        'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        isRead
                          ? 'bg-momora-surface-subtle text-momora-muted dark:bg-[#28212f] dark:text-[#9c8ea7]'
                          : 'bg-momora-lavender-bg text-momora-purple dark:bg-[#3b2745] dark:text-[#d4b3dc]',
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                          {sanitizeDisplayText(item.title)}
                        </h3>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        {!isRead && <Badge tone="rose" dot>Unread</Badge>}
                      </div>
                      {subtitle && (
                        <p className="text-xs font-medium text-momora-subtitle dark:text-[#c7bccd]">
                          {subtitle}
                        </p>
                      )}
                      {detail && (
                        <p className="text-xs leading-relaxed text-momora-muted dark:text-[#a69cad]">
                          {detail}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:pl-4">
                    {!isRead ? (
                      <Button
                        size="sm"
                        variant="outline"
                        isLoading={markingId === item.id}
                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => void handleMarkSingleRead(item)}
                      >
                        Mark read
                      </Button>
                    ) : null}

                    <Button
                      size="sm"
                      variant="secondary"
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      onClick={() => void handleOpenNotification(item)}
                    >
                      Open
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}
