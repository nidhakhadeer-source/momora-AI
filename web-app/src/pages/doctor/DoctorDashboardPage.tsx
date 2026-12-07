import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileWarning,
  MessageSquareHeart,
  Pill,
  RefreshCw,
  Stethoscope,
  Users,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  DataTable,
  EmptyState,
  ErrorBanner,
  PageHeader,
  StatCard,
  type TableColumn,
} from '@/components'
import { useAuth } from '@/hooks'
import { doctorService } from '@/services'
import type { DoctorDashboardData, DoctorReviewItem } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

interface GroupedReviewRow {
  patientId: string
  patientName: string
  gestationalAge: string
  reportCount: number
  reportTypes: string[]
}

export function DoctorDashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [dashboard, setDashboard] = useState<DoctorDashboardData | null>(null)
  const [clinicSubtitle, setClinicSubtitle] = useState<string>('')
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fetchDashboardPayload = useCallback(async () => {
    const [dashResult, profileResult] = await Promise.allSettled([
      doctorService.getDashboard(),
      doctorService.getProfile(),
    ])

    let nextDashboard: DoctorDashboardData
    if (dashResult.status === 'fulfilled' && dashResult.value.success && dashResult.value.data) {
      nextDashboard = dashResult.value.data
    } else if (dashResult.status === 'rejected') {
      throw dashResult.reason
    } else {
      const message =
        dashResult.status === 'fulfilled'
          ? dashResult.value.message || 'Failed to load doctor dashboard.'
          : 'Failed to load doctor dashboard.'
      throw new Error(message)
    }

    const nextClinic =
      profileResult.status === 'fulfilled' && profileResult.value.success && profileResult.value.data
        ? profileResult.value.data.clinic || ''
        : ''

    return { nextDashboard, nextClinic }
  }, [])

  const refreshDashboard = useCallback(
    async (background = true) => {
      if (background) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      setErrorMessage(null)

      try {
        const { nextDashboard, nextClinic } = await fetchDashboardPayload()
        setDashboard(nextDashboard)
        if (nextClinic) {
          setClinicSubtitle(nextClinic)
        }
      } catch (error) {
        setErrorMessage(getErrorMessage(error, 'Unable to load clinical dashboard right now.'))
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [fetchDashboardPayload],
  )

  useEffect(() => {
    let active = true
    fetchDashboardPayload()
      .then(({ nextDashboard, nextClinic }) => {
        if (!active) return
        setDashboard(nextDashboard)
        if (nextClinic) {
          setClinicSubtitle(nextClinic)
        }
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Unable to load clinical dashboard right now.'))
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [fetchDashboardPayload])

  const groupedReviews = useMemo<GroupedReviewRow[]>(() => {
    const items: DoctorReviewItem[] = dashboard?.reviewItems ?? []
    const map = new Map<string, GroupedReviewRow>()

    items.forEach((item) => {
      const pid = String(item.patientId || item.patient_id || item.id || item.patientName)
      const existing = map.get(pid)
      if (existing) {
        existing.reportCount += 1
        if (item.reportType && !existing.reportTypes.includes(item.reportType)) {
          existing.reportTypes.push(item.reportType)
        }
      } else {
        map.set(pid, {
          patientId: pid,
          patientName: item.patientName,
          gestationalAge: sanitizeDisplayText(item.gestationalAge, 'Gestational week recorded'),
          reportCount: 1,
          reportTypes: item.reportType ? [item.reportType] : ['Report'],
        })
      }
    })

    return Array.from(map.values())
  }, [dashboard?.reviewItems])

  const reviewColumns: TableColumn<GroupedReviewRow>[] = [
    {
      key: 'patientName',
      header: 'Patient',
      render: (row) => (
        <div>
          <p className="font-semibold text-momora-purple-text dark:text-[#ede7ef]">
            {row.patientName}
          </p>
          <p className="text-xs text-momora-muted dark:text-[#b4a7be]">{row.gestationalAge}</p>
        </div>
      ),
    },
    {
      key: 'reportTypes',
      header: 'Pending Reports',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="rose">
            {row.reportCount} {row.reportCount === 1 ? 'report' : 'reports'}
          </Badge>
          {row.reportTypes.slice(0, 2).map((type) => (
            <Badge key={type} tone="neutral">
              {type}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      className: 'text-right',
      render: (row) => (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            onClick={(e) => {
              e.stopPropagation()
              navigate(`/doctor/patients/${encodeURIComponent(row.patientId)}`)
            }}
          >
            Review
          </Button>
        </div>
      ),
    },
  ]

  if (isLoading) {
    return <DashboardSkeleton />
  }

  if (errorMessage && !dashboard) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Doctor Portal"
          title={`Welcome, ${user?.name || 'Doctor'}`}
          subtitle="Manage your assigned maternity caseload, daily clinic visits, and pending reports."
        />
        <ErrorBanner message={errorMessage} onRetry={() => void refreshDashboard(false)} />
      </div>
    )
  }

  const rawName = dashboard?.doctorName || user?.name || 'Doctor'
  const displayDoctorName = rawName.toLowerCase().startsWith('dr.') ? rawName : `Dr. ${rawName}`
  const clinicLabel = dashboard?.clinicName || clinicSubtitle || 'Momora Clinical Practice'
  const dateLabel = sanitizeDisplayText(dashboard?.dateText)
  const eyebrowText = dateLabel ? `${clinicLabel} · ${dateLabel}` : clinicLabel

  const nextAppointment =
    dashboard?.nextAppointment &&
    dashboard.nextAppointment.timeText !== 'None scheduled' &&
    dashboard.nextAppointment.patientName !== 'No upcoming appointments'
      ? dashboard.nextAppointment
      : null

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrowText}
        title={displayDoctorName}
        subtitle="Clinical overview of your assigned patients, today's consultation schedule, and reports awaiting review."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
              onClick={() => void refreshDashboard(true)}
              disabled={isRefreshing}
            >
              Refresh
            </Button>
            <Link to="/doctor/prescriptions/new">
              <Button size="sm" leftIcon={<Pill className="h-4 w-4" />}>
                Issue E-Prescription
              </Button>
            </Link>
          </>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshDashboard(true)} />
      )}

      {/* Caseload & Daily Activity KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link to="/doctor/patients" className="block transition hover:-translate-y-0.5">
          <StatCard
            label="Assigned Patients"
            value={dashboard?.assignedPatientsCount ?? 0}
            meta="Active antenatal caseload · View directory"
            tone="purple"
            icon={<Users className="h-5 w-5" />}
          />
        </Link>

        <Link to="/doctor/schedule" className="block transition hover:-translate-y-0.5">
          <StatCard
            label="Visits Today"
            value={dashboard?.visitsTodayCount ?? 0}
            meta={`${dashboard?.upcomingVisitsCount ?? 0} upcoming · ${dashboard?.completedVisitsCount ?? 0} completed`}
            tone="mint"
            icon={<CalendarClock className="h-5 w-5" />}
          />
        </Link>

        <StatCard
          label="Reports to Review"
          value={dashboard?.toReviewCount ?? 0}
          meta={
            (dashboard?.toReviewCount ?? 0) > 0
              ? `${groupedReviews.length} ${groupedReviews.length === 1 ? 'patient' : 'patients'} with lab or ultrasound updates`
              : 'All lab & ultrasound updates reviewed'
          }
          tone="rose"
          icon={<FileWarning className="h-5 w-5" />}
        />
      </div>

      {/* Main Clinical Workspace Split */}
      <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        <Card>
          <CardHeader
            title="Needs Your Review"
            subtitle="Unreviewed lab and ultrasound uploads from assigned patients"
            action={
              <div className="flex items-center gap-2">
                {groupedReviews.length > 0 && (
                  <Badge tone="rose">{groupedReviews.length} pending</Badge>
                )}
                <Link
                  to="/doctor/patients"
                  className="text-xs font-semibold text-momora-purple hover:underline dark:text-[#d4b3dc]"
                >
                  All patients
                </Link>
              </div>
            }
          />

          {groupedReviews.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="h-5 w-5" />}
              title="All reports reviewed"
              description="New lab and ultrasound reports uploaded by your patients will appear here."
              action={
                <Link to="/doctor/patients">
                  <Button size="sm" variant="secondary">
                    Open Patient Directory
                  </Button>
                </Link>
              }
            />
          ) : (
            <DataTable
              columns={reviewColumns}
              data={groupedReviews}
              getRowKey={(row) => row.patientId}
              onRowClick={(row) => navigate(`/doctor/patients/${encodeURIComponent(row.patientId)}`)}
            />
          )}
        </Card>

        <div className="space-y-6">
          {/* Next Appointment Card */}
          <Card>
            <CardHeader
              title="Next Appointment"
              subtitle="Upcoming patient on today's schedule"
              action={
                <Link
                  to="/doctor/schedule"
                  className="text-xs font-semibold text-momora-purple hover:underline dark:text-[#d4b3dc]"
                >
                  Full schedule
                </Link>
              }
            />

            {nextAppointment ? (
              <div className="space-y-4 rounded-xl border border-[#eadce8] bg-[#fdf8fb] p-4 dark:border-[#3e2e44] dark:bg-[#241c29]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-momora-purple-text dark:text-[#ede7ef]">
                      {nextAppointment.patientName}
                    </p>
                    <p className="mt-0.5 text-xs text-momora-muted dark:text-[#b4a7be]">
                      {nextAppointment.visitType}
                    </p>
                  </div>
                  <Badge tone="purple">{nextAppointment.timeText}</Badge>
                </div>

                {(nextAppointment.mode || nextAppointment.futureNote) && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-momora-muted dark:text-[#b4a7be]">
                    {nextAppointment.mode && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-momora-purple-text dark:bg-[#1a1620] dark:text-[#ede7ef]">
                        <Stethoscope className="h-3.5 w-3.5 text-momora-purple" />
                        {nextAppointment.mode}
                      </span>
                    )}
                    {nextAppointment.futureNote && (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#2e6f4e] dark:text-[#8fd4ae]" />
                        {sanitizeDisplayText(nextAppointment.futureNote)}
                      </span>
                    )}
                  </div>
                )}

                <Link to="/doctor/schedule" className="block">
                  <Button variant="secondary" size="sm" fullWidth rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    Open Appointment Schedule
                  </Button>
                </Link>
              </div>
            ) : (
              <EmptyState
                icon={<CalendarClock className="h-5 w-5" />}
                title="No upcoming visits today"
                description="Your remaining appointment slots for today are clear."
                action={
                  <Link to="/doctor/availability">
                    <Button size="sm" variant="secondary">
                      Manage Availability
                    </Button>
                  </Link>
                }
              />
            )}
          </Card>

          {/* Clinical Quick Actions */}
          <Card>
            <CardHeader title="Clinical Quick Actions" subtitle="Common daily workflows" />
            <div className="grid gap-2.5">
              <Link
                to="/doctor/prescriptions/new"
                className="flex items-center justify-between rounded-xl border border-[#eadce8] bg-[#fdf5f9] px-3.5 py-3 text-sm font-semibold text-momora-purple-text transition hover:border-momora-rose/40 dark:border-[#422f43] dark:bg-[#271d29] dark:text-[#ede7ef]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Pill className="h-4 w-4 text-momora-rose" />
                  Issue E-Prescription
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/doctor/consultations"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-3.5 py-2.5 text-sm font-medium text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <MessageSquareHeart className="h-4 w-4 text-momora-purple" />
                  Patient Consultations
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/doctor/availability"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-3.5 py-2.5 text-sm font-medium text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-momora-purple" />
                  Clinic Availability Slots
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/doctor/patients"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-3.5 py-2.5 text-sm font-medium text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-momora-purple" />
                  View Assigned Patients
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
