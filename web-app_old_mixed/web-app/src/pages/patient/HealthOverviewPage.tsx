import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  HeartPulse,
  RefreshCw,
  Scale,
  ShieldCheck,
  Stethoscope,
  Thermometer,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorBanner,
  PageHeader,
} from '@/components'
import { patientService } from '@/services'
import type { HealthMonitoringData } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

export function HealthOverviewPage() {
  const [vitals, setVitals] = useState<HealthMonitoringData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const refreshVitals = useCallback(async (background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await patientService.getHealthVitals()
      if (response.success && response.data) {
        setVitals(response.data)
      } else {
        throw new Error(response.message || 'Unable to load vitals summary.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch health monitoring summary.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    patientService
      .getHealthVitals()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setVitals(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load vitals summary.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch health monitoring summary.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={sanitizeDisplayText(vitals?.lastRecordedText, 'Vitals Monitoring')}
        title="Health Overview"
        subtitle="Real-time clinical snapshot across your latest blood pressure, heart rate, maternal weight, and oral temperature."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
              onClick={() => void refreshVitals(true)}
              disabled={isRefreshing}
            >
              Refresh
            </Button>
            <Link to="/patient/symptoms">
              <Button size="sm" leftIcon={<Thermometer className="h-4 w-4" />}>
                Log Symptom
              </Button>
            </Link>
          </>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshVitals(true)} />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/patient/blood-pressure" className="group block">
          <Card className="h-full transition group-hover:border-momora-purple/40 group-hover:shadow-md">
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fdf0f4] text-momora-rose dark:bg-[#35202d] dark:text-[#e5a8c2]">
                <HeartPulse className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-momora-muted transition group-hover:translate-x-0.5" />
            </div>
            <p className="mt-4 text-xs font-semibold text-momora-muted uppercase dark:text-[#9c8ea7]">
              Blood Pressure
            </p>
            <p className="mt-1 text-2xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
              {vitals?.bloodPressure || '--/--'}
            </p>
            <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
              {vitals?.bloodPressureUnit || 'mmHg'}
            </p>
          </Card>
        </Link>

        <Card>
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
              <Activity className="h-5 w-5" />
            </div>
            <Badge tone="mint">Pulse</Badge>
          </div>
          <p className="mt-4 text-xs font-semibold text-momora-muted uppercase dark:text-[#9c8ea7]">
            Heart Rate
          </p>
          <p className="mt-1 text-2xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
            {vitals?.heartRate || '--'}
          </p>
          <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
            {vitals?.heartRateUnit || 'beats per minute'}
          </p>
        </Card>

        <Link to="/patient/weight" className="group block">
          <Card className="h-full transition group-hover:border-momora-purple/40 group-hover:shadow-md">
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf7f1] text-[#2e6f4e] dark:bg-[#193026] dark:text-[#8fd4ae]">
                <Scale className="h-5 w-5" />
              </div>
              <ArrowRight className="h-4 w-4 text-momora-muted transition group-hover:translate-x-0.5" />
            </div>
            <p className="mt-4 text-xs font-semibold text-momora-muted uppercase dark:text-[#9c8ea7]">
              Weight
            </p>
            <p className="mt-1 text-2xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
              {vitals?.weight || '--'}
            </p>
            <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
              {sanitizeDisplayText(vitals?.weightDelta, 'kg')}
            </p>
          </Card>
        </Link>

        <Card>
          <div className="flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fef3dc] text-[#b45309] dark:bg-[#3b2e1d] dark:text-[#fbbf24]">
              <Thermometer className="h-5 w-5" />
            </div>
            <Badge tone="neutral">Oral</Badge>
          </div>
          <p className="mt-4 text-xs font-semibold text-momora-muted uppercase dark:text-[#9c8ea7]">
            Temperature
          </p>
          <p className="mt-1 text-2xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
            {vitals?.temperature || '--'}
          </p>
          <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
            {sanitizeDisplayText(vitals?.temperatureUnit, '°C · Oral')}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Care Team Sync"
            subtitle="Your vitals and uploaded medical reports are shared with your obstetrician"
            action={
              <Badge tone="mint">
                <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                Active
              </Badge>
            }
          />
          <div className="flex items-center justify-between gap-4 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/50 p-4 dark:border-[#342a3d] dark:bg-[#241e2c]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                  {vitals?.doctorName || 'Assigned Doctor'}
                </p>
                <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                  Receives blood pressure, weight, and symptom updates
                </p>
              </div>
            </div>
            <Link to="/patient/doctor-advice">
              <Button size="sm" variant="secondary">
                Message
              </Button>
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Log New Measurements"
            subtitle="Open a dedicated tracker to record today's readings"
          />
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Link
              to="/patient/blood-pressure"
              className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-4 py-3 text-sm font-semibold text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
            >
              <span>Blood Pressure</span>
              <ArrowRight className="h-4 w-4 text-momora-muted" />
            </Link>

            <Link
              to="/patient/weight"
              className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-4 py-3 text-sm font-semibold text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
            >
              <span>Weight Tracker</span>
              <ArrowRight className="h-4 w-4 text-momora-muted" />
            </Link>

            <Link
              to="/patient/symptoms"
              className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-4 py-3 text-sm font-semibold text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
            >
              <span>Symptom Logger</span>
              <ArrowRight className="h-4 w-4 text-momora-muted" />
            </Link>

            <Link
              to="/patient/reports"
              className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-4 py-3 text-sm font-semibold text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
            >
              <span>Medical Reports</span>
              <ArrowRight className="h-4 w-4 text-momora-muted" />
            </Link>
          </div>
        </Card>
      </div>
    </div>
  )
}
