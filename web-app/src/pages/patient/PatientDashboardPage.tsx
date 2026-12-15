import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  Apple,
  ArrowRight,
  Baby,
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardList,
  FileText,
  HeartPulse,
  MessageSquareHeart,
  Pill,
  RefreshCw,
  Scale,
  Sparkles,
  Stethoscope,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  EmptyState,
  ErrorBanner,
  PageHeader,
} from '@/components'
import { useAuth, useToast } from '@/hooks'
import { patientService } from '@/services'
import type { PatientDashboardData, PregnancyDetailsData } from '@/types'
import {
  cn,
  computeMetricsFromDashboard,
  getErrorMessage,
  sanitizeDisplayText,
  syncPregnancyDetailsWithAndroid,
} from '@/utils'

export function PatientDashboardPage() {
  const { user, updateUser } = useAuth()
  const { showToast } = useToast()
  const latestUserRef = useRef(user)

  useEffect(() => {
    latestUserRef.current = user
  }, [user])

  const [dashboard, setDashboard] = useState<PatientDashboardData | null>(null)
  const [pregnancy, setPregnancy] = useState<PregnancyDetailsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [markingId, setMarkingId] = useState<number | null>(null)

  const fetchDashboardPayload = useCallback(async () => {
    const [dashResult, pregResult, profileResult] = await Promise.allSettled([
      patientService.getDashboard(),
      patientService.getPregnancyDetails(),
      patientService.getProfile(),
    ])

    let rawDashboard: PatientDashboardData
    if (dashResult.status === 'fulfilled' && dashResult.value.success && dashResult.value.data) {
      rawDashboard = dashResult.value.data
    } else if (dashResult.status === 'rejected') {
      throw dashResult.reason
    } else {
      const message =
        dashResult.status === 'fulfilled'
          ? dashResult.value.message || 'Failed to load dashboard data.'
          : 'Failed to load dashboard data.'
      throw new Error(message)
    }

    const rawPregnancy =
      pregResult.status === 'fulfilled' && pregResult.value.success && pregResult.value.data
        ? pregResult.value.data
        : null

    const profileData =
      profileResult.status === 'fulfilled' && profileResult.value.success && profileResult.value.data
        ? profileResult.value.data
        : null

    const syncedPregnancy = rawPregnancy ? syncPregnancyDetailsWithAndroid(rawPregnancy) : null
    const metrics = syncedPregnancy?.metrics ?? computeMetricsFromDashboard(rawDashboard)

    const nextDashboard: PatientDashboardData = metrics
      ? {
          ...rawDashboard,
          trimesterText: metrics.trimesterText,
          gestationalAgeText: metrics.gestationalAgeText,
          dueDateText: `Due ${metrics.eddFormatted} · Pregnancy details ➔`,
          progressPercent: metrics.progress,
        }
      : rawDashboard

    const nextPregnancy: PregnancyDetailsData | null = syncedPregnancy
      ? {
          ...syncedPregnancy.details,
          assignedDoctorName:
            syncedPregnancy.details.assignedDoctorName ||
            profileData?.careTeamDoctorName ||
            'Care team linked in profile',
        }
      : null

    return { nextDashboard, nextPregnancy, profileData }
  }, [])

  const syncProfileHeader = useCallback(
    (profileData: { fullName?: string; patientName?: string | null; photoUrl?: string | null; profilePhoto?: string | null } | null) => {
      const currentUser = latestUserRef.current
      if (!profileData || !currentUser) return
      const nextName = (profileData.fullName || profileData.patientName || '').trim()
      const nextPhoto = profileData.photoUrl || profileData.profilePhoto || null
      if ((nextName && nextName !== currentUser.name) || (nextPhoto && nextPhoto !== currentUser.profile_photo)) {
        updateUser({
          ...(nextName ? { name: nextName } : {}),
          ...(nextPhoto ? { profile_photo: nextPhoto } : {}),
        })
      }
    },
    [updateUser],
  )

  const refreshDashboard = useCallback(
    async (background = true) => {
      if (background) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      setErrorMessage(null)

      try {
        const { nextDashboard, nextPregnancy, profileData } = await fetchDashboardPayload()
        setDashboard(nextDashboard)
        if (nextPregnancy) {
          setPregnancy(nextPregnancy)
        }
        syncProfileHeader(profileData)
      } catch (error) {
        setErrorMessage(getErrorMessage(error, 'Unable to load your patient dashboard right now.'))
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [fetchDashboardPayload, syncProfileHeader],
  )

  useEffect(() => {
    let active = true
    fetchDashboardPayload()
      .then(({ nextDashboard, nextPregnancy, profileData }) => {
        if (!active) return
        setDashboard(nextDashboard)
        if (nextPregnancy) {
          setPregnancy(nextPregnancy)
        }
        syncProfileHeader(profileData)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Unable to load your patient dashboard right now.'))
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [fetchDashboardPayload, syncProfileHeader])

  const handleMarkTaken = async (medicationId: number, title: string) => {
    setMarkingId(medicationId)
    try {
      const response = await patientService.markMedicationTaken(medicationId)
      if (response.success) {
        showToast({
          tone: 'success',
          title: 'Medication logged',
          description: `${title} marked as taken for today.`,
        })
        await refreshDashboard(true)
      } else {
        showToast({
          tone: 'error',
          title: 'Could not update medication',
          description: response.message || 'Please try again.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Update failed',
        description: getErrorMessage(error, 'Could not mark medication as taken.'),
      })
    } finally {
      setMarkingId(null)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  if (errorMessage && !dashboard) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Patient Portal"
          title={`Welcome back, ${user?.name || 'Patient'}`}
          subtitle="Track your pregnancy milestones, daily medications, and vitals."
        />
        <ErrorBanner
          message={errorMessage}
          onRetry={() => void refreshDashboard(false)}
        />
      </div>
    )
  }

  const patientName = dashboard?.patientName || user?.name || 'Patient'
  const rawProgress = dashboard?.progressPercent ?? 0
  const normalizedProgress = rawProgress > 0 && rawProgress <= 1 ? Math.round(rawProgress * 100) : Math.round(rawProgress)
  const progressClamped = Math.min(100, Math.max(0, normalizedProgress))
  const careItems = dashboard?.dailyCareItems ?? []
  const appointmentItems = careItems.filter((item) => item.isAppointment)
  const medicationItems = careItems.filter((item) => !item.isAppointment)
  const completedMedsCount = medicationItems.filter((item) => item.isTaken).length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={dashboard?.dateText || 'Maternal Care Overview'}
        title={`Hello, ${patientName}`}
        subtitle="Your daily pregnancy progress, recorded vitals, and care checklist synced with your care team."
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
            <Link to="/patient/ai-chat">
              <Button size="sm" leftIcon={<Sparkles className="h-4 w-4" />}>
                Ask Momora AI
              </Button>
            </Link>
          </>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshDashboard(true)} />
      )}

      {/* Pregnancy Progress Hero Card */}
      <Card
        padding="lg"
        className="relative overflow-hidden border-[#eadce8] bg-gradient-to-br from-[#fdf8fb] via-white to-[#f6eff9] dark:border-[#3b2f45] dark:from-[#231b29] dark:via-[#1e1a24] dark:to-[#271e2f]"
      >
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-center">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="purple">{dashboard?.trimesterText || 'Pregnancy Tracker'}</Badge>
              {pregnancy?.countdownText && (
                <Badge tone="neutral">{sanitizeDisplayText(pregnancy.countdownText)}</Badge>
              )}
            </div>

            <div>
              <h2 className="text-2xl font-bold tracking-tight text-momora-purple-text sm:text-3xl dark:text-[#ede7ef]">
                {sanitizeDisplayText(dashboard?.gestationalAgeText, 'Gestational week not set')}
              </h2>
              <p className="mt-1 text-sm text-momora-muted dark:text-[#b4a7be]">
                {sanitizeDisplayText(dashboard?.dueDateText, 'Open pregnancy details to review your timeline')}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-momora-purple dark:text-[#d4b3dc]">
                <span>Pregnancy Progress</span>
                <span>{progressClamped}% completed</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e9dfef] dark:bg-[#33293c]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#a06884] to-[#6e4f76] transition-all duration-500"
                  style={{ width: `${progressClamped}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-momora-border-subtle bg-white/85 p-4 dark:border-[#382e40] dark:bg-[#1a1620]/80">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wider text-momora-muted uppercase dark:text-[#9c8ea7]">
                  Assigned Care Clinician
                </p>
                <p className="truncate text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                  {pregnancy?.assignedDoctorName || 'Care team linked in profile'}
                </p>
                {pregnancy?.assignedDoctorSpecialty && (
                  <p className="truncate text-xs text-momora-muted dark:text-[#b4a7be]">
                    {pregnancy.assignedDoctorSpecialty}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-momora-border-subtle pt-3 dark:border-[#2e2536]">
              <Link
                to="/patient/pregnancy"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-momora-purple hover:underline dark:text-[#d4b3dc]"
              >
                Pregnancy details
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/patient/doctor-advice"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-momora-rose hover:underline dark:text-[#e5a8c2]"
              >
                Message doctor
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </Card>

      {/* Vitals Summary Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link to="/patient/blood-pressure" className="group block">
          <Card className="h-full transition group-hover:border-momora-purple/40 group-hover:shadow-md">
            <div className="flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fdf0f4] text-momora-rose dark:bg-[#35202d] dark:text-[#e5a8c2]">
                <HeartPulse className="h-5 w-5" />
              </div>
              <Badge tone="neutral">mmHg</Badge>
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold tracking-wider text-momora-muted uppercase dark:text-[#9c8ea7]">
                Blood Pressure
              </p>
              <p className="mt-1 text-2xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {dashboard?.bloodPressureValue || '--/--'}
              </p>
              <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                {dashboard?.bloodPressureTime || 'No readings logged yet'}
              </p>
            </div>
          </Card>
        </Link>

        <Link to="/patient/weight" className="group block">
          <Card className="h-full transition group-hover:border-momora-purple/40 group-hover:shadow-md">
            <div className="flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
                <Scale className="h-5 w-5" />
              </div>
              <Badge tone="neutral">Weight</Badge>
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold tracking-wider text-momora-muted uppercase dark:text-[#9c8ea7]">
                Weight Tracker
              </p>
              <p className="mt-1 text-2xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {dashboard?.weightValue || '-- kg'}
              </p>
              <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                {dashboard?.weightTime || 'No readings logged yet'}
              </p>
            </div>
          </Card>
        </Link>

        <Link to="/patient/health" className="group block sm:col-span-2 lg:col-span-1">
          <Card className="h-full transition group-hover:border-momora-purple/40 group-hover:shadow-md">
            <div className="flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf7f1] text-[#2e6f4e] dark:bg-[#193026] dark:text-[#8fd4ae]">
                <Activity className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-momora-muted transition group-hover:translate-x-0.5" />
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold tracking-wider text-momora-muted uppercase dark:text-[#9c8ea7]">
                Health & Symptoms
              </p>
              <p className="mt-1 text-lg font-bold text-momora-purple-text dark:text-[#ede7ef]">
                Full Monitoring & Logs
              </p>
              <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                View heart rate, temperature, or log daily symptoms
              </p>
            </div>
          </Card>
        </Link>
      </div>

      {/* Main Content Split: Daily Care Checklist & Care Shortcuts */}
      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHeader
            title="Daily Care Checklist"
            subtitle={
              medicationItems.length > 0
                ? `${completedMedsCount} of ${medicationItems.length} medication tasks completed today`
                : 'Medications and upcoming scheduled visits'
            }
            action={
              <Link
                to="/patient/medications"
                className="text-xs font-semibold text-momora-purple hover:underline dark:text-[#d4b3dc]"
              >
                All medications
              </Link>
            }
          />

          {careItems.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="h-5 w-5" />}
              title="All clear for today"
              description="No scheduled medications or upcoming appointments appear on today's checklist."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link to="/patient/medications">
                    <Button size="sm" variant="secondary">
                      Manage Medications
                    </Button>
                  </Link>
                  <Link to="/patient/appointments">
                    <Button size="sm">View Appointments</Button>
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="space-y-3">
              {appointmentItems.map((item) => (
                <Link
                  key={`appt-${item.id}`}
                  to="/patient/appointments"
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#eadce8] bg-[#fdf7fa] p-3.5 transition hover:border-momora-rose/40 dark:border-[#412c3c] dark:bg-[#271b25]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-momora-rose shadow-xs dark:bg-[#352331] dark:text-[#e5a8c2]">
                      <Calendar className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-momora-muted dark:text-[#b4a7be]">
                        {sanitizeDisplayText(item.subtitle)}
                      </p>
                    </div>
                  </div>
                  <Badge tone="rose">Appointment</Badge>
                </Link>
              ))}

              {medicationItems.map((item) => {
                const isBusy = markingId === item.id
                return (
                  <div
                    key={`med-${item.id}`}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-xl border p-3.5 transition',
                      item.isTaken
                        ? 'border-[#d6ebdf] bg-[#f4fbf7] dark:border-[#244333] dark:bg-[#192821]'
                        : 'border-momora-border-subtle bg-white dark:border-[#342a3d] dark:bg-[#221c29]',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                          item.isTaken
                            ? 'bg-[#e3f5eb] text-[#2e6f4e] dark:bg-[#214232] dark:text-[#8fd4ae]'
                            : 'bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]',
                        )}
                      >
                        <Pill className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                          {sanitizeDisplayText(item.title)}
                        </p>
                        <p className="truncate text-xs text-momora-muted dark:text-[#b4a7be]">
                          {sanitizeDisplayText(item.subtitle)}
                        </p>
                      </div>
                    </div>

                    {item.isTaken ? (
                      <Badge tone="mint">
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                        Taken
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        isLoading={isBusy}
                        leftIcon={<Circle className="h-3.5 w-3.5" />}
                        onClick={() => void handleMarkTaken(item.id, item.title)}
                      >
                        Mark Taken
                      </Button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Explore Care" subtitle="Weekly fetal & nutritional guidance" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <Link
                to="/patient/baby-development"
                className="flex items-center justify-between gap-3 rounded-xl border border-momora-border-subtle p-3.5 transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:hover:bg-[#251f2d]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
                    <Baby className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                      Baby Growth
                    </p>
                    <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                      Milestones & week-by-week size
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/patient/nutrition"
                className="flex items-center justify-between gap-3 rounded-xl border border-momora-border-subtle p-3.5 transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:hover:bg-[#251f2d]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf7f1] text-[#2e6f4e] dark:bg-[#193026] dark:text-[#8fd4ae]">
                    <Apple className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                      Nutrition Plan
                    </p>
                    <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                      Trimester-specific meal guidance
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>
            </div>
          </Card>

          <Card>
            <CardHeader title="Care Shortcuts" subtitle="Jump directly to clinical tools" />
            <div className="grid gap-2.5">
              <Link
                to="/patient/ml-assessment"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-3.5 py-2.5 text-sm font-medium text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Activity className="h-4 w-4 text-momora-purple" />
                  Maternal Health ML Assessment
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/patient/doctor-advice"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-3.5 py-2.5 text-sm font-medium text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <MessageSquareHeart className="h-4 w-4 text-momora-rose" />
                  Contact My Doctor
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/patient/reports"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-3.5 py-2.5 text-sm font-medium text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-momora-purple" />
                  Medical Reports
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/patient/prescriptions"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-3.5 py-2.5 text-sm font-medium text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Pill className="h-4 w-4 text-momora-purple" />
                  E-Prescriptions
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
