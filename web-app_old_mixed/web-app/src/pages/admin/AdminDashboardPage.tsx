import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  RefreshCw,
  Settings,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorBanner,
  PageHeader,
  RegistrationsChart,
  StatCard,
} from '@/components'
import { adminService } from '@/services'
import type { AdminDashboardData } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

export function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fetchDashboardPayload = useCallback(async () => {
    const response = await adminService.getDashboard()
    if (response.success && response.data) {
      return response.data
    }
    throw new Error(response.message || 'Failed to load admin dashboard.')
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
        const data = await fetchDashboardPayload()
        setDashboard(data)
      } catch (error) {
        setErrorMessage(getErrorMessage(error, 'Unable to load system overview right now.'))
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
      .then((data) => {
        if (!active) return
        setDashboard(data)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Unable to load system overview right now.'))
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

  if (isLoading) {
    return <DashboardSkeleton />
  }

  if (errorMessage && !dashboard) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Admin Portal"
          title="Care, well organized"
          subtitle="Monitor patient and clinician accounts, registration trends, and system tools."
        />
        <ErrorBanner message={errorMessage} onRetry={() => void refreshDashboard(false)} />
      </div>
    )
  }

  const totalPatients = dashboard?.totalPatientsCount ?? 0
  const activePatients = dashboard?.activePatientsCount ?? 0
  const inactivePatients = dashboard?.inactivePatientsCount ?? 0

  const totalDoctors = dashboard?.totalDoctorsCount ?? 0
  const activeDoctors = dashboard?.activeDoctorsCount ?? 0
  const inactiveDoctors = dashboard?.inactiveDoctorsCount ?? 0

  const updatedLabel = sanitizeDisplayText(dashboard?.lastUpdatedText, 'Synced with backend')

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Admin Portal · ${updatedLabel}`}
        title="Care, well organized"
        subtitle="Real-time directory metrics, monthly patient onboarding velocity, and clinician access management."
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
            <Link to="/admin/doctors/new">
              <Button size="sm" leftIcon={<UserPlus className="h-4 w-4" />}>
                Add Doctor
              </Button>
            </Link>
          </>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshDashboard(true)} />
      )}

      {/* Primary Role Counts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-momora-muted uppercase dark:text-[#9c8ea7]">
                Total Patients
              </p>
              <p className="mt-1 text-3xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {totalPatients}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fdf0f4] text-momora-rose dark:bg-[#35202d] dark:text-[#e5a8c2]">
              <Users className="h-5 w-5" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-momora-border-subtle pt-3 dark:border-[#2e2536]">
            <Badge tone="mint">
              <UserCheck className="mr-1 h-3.5 w-3.5" />
              {activePatients} active
            </Badge>
            <Badge tone="neutral">
              <UserX className="mr-1 h-3.5 w-3.5" />
              {inactivePatients} inactive
            </Badge>
            <Link
              to="/admin/patients"
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-momora-purple hover:underline dark:text-[#d4b3dc]"
            >
              Manage patients
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-momora-muted uppercase dark:text-[#9c8ea7]">
                Total Doctors
              </p>
              <p className="mt-1 text-3xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {totalDoctors}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
              <Stethoscope className="h-5 w-5" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-momora-border-subtle pt-3 dark:border-[#2e2536]">
            <Badge tone="mint">
              <UserCheck className="mr-1 h-3.5 w-3.5" />
              {activeDoctors} active
            </Badge>
            <Badge tone="neutral">
              <UserX className="mr-1 h-3.5 w-3.5" />
              {inactiveDoctors} inactive
            </Badge>
            <Link
              to="/admin/doctors"
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-momora-purple hover:underline dark:text-[#d4b3dc]"
            >
              Manage doctors
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Registration Trend & Account Management */}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title="Patient Registrations"
            subtitle="New patient sign-ups over the last 4 months"
            action={<Badge tone="purple">Live DB Trend</Badge>}
          />
          <RegistrationsChart
            months={dashboard?.registrationMonths ?? []}
            values={dashboard?.registrationTrendValues ?? []}
          />
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Account Management" subtitle="Directory, onboarding, and security" />
            <div className="grid gap-2.5">
              <Link
                to="/admin/doctors"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-3.5 py-3 transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:hover:bg-[#251f2d]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
                    <Stethoscope className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                      Manage Doctors
                    </p>
                    <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                      {totalDoctors} doctor accounts ({activeDoctors} active)
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/admin/patients"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-3.5 py-3 transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:hover:bg-[#251f2d]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fdf0f4] text-momora-rose dark:bg-[#35202d] dark:text-[#e5a8c2]">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                      Manage Patients
                    </p>
                    <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                      {totalPatients} patient accounts ({activePatients} active)
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/admin/doctors/new"
                className="flex items-center justify-between rounded-xl border border-[#eadce8] bg-[#fdf7fa] px-3.5 py-3 transition hover:border-momora-rose/40 dark:border-[#422f43] dark:bg-[#271d29]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-momora-purple shadow-xs dark:bg-[#34273c] dark:text-[#e0c3ea]">
                    <UserPlus className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                      Add New Doctor
                    </p>
                    <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                      Provision clinician credentials & clinic assignment
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>
            </div>
          </Card>

          <Card>
            <div className="space-y-3">
              <Link
                to="/admin/pharmacy-verification"
                className="flex items-center justify-between gap-3 rounded-xl border border-momora-border-subtle p-3.5 transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:hover:bg-[#251f2d]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fce4ec] text-momora-purple-dark dark:bg-[#382234] dark:text-[#e5a8c2]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                      Pharmacy Verification
                    </p>
                    <p className="truncate text-xs text-momora-muted dark:text-[#b4a7be]">
                      Verify code &amp; dispense e-prescriptions
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-momora-muted" />
              </Link>

              <Link
                to="/admin/settings"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-3.5 py-2.5 text-sm font-medium text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Settings className="h-4 w-4 text-momora-purple" />
                  Security, Sessions &amp; Settings
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>
            </div>
          </Card>

          <StatCard
            label="Active Care Directory"
            value={activePatients + activeDoctors}
            meta={`${activePatients} active patients · ${activeDoctors} active doctors`}
            tone="mint"
            icon={<UserCheck className="h-5 w-5" />}
          />
        </div>
      </div>
    </div>
  )
}
