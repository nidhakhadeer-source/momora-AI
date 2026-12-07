import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  HeartPulse,
  RefreshCw,
  Scale,
  Thermometer,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorBanner,
  NormalizedTrendChart,
  PageHeader,
  StatCard,
  Tabs,
} from '@/components'
import { doctorService } from '@/services'
import type { ChartPoint, PatientHealthMonitoringData } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

function normalizeMmHgSeries(values: number[]): ChartPoint[] {
  if (values.length === 0) return []
  return values.map((val, idx) => {
    const x = values.length > 1 ? idx / (values.length - 1) : 0.5
    const y = 1 - (val - 50) / 130
    return {
      first: Number(x.toFixed(2)),
      second: Number(Math.max(0.05, Math.min(0.95, y)).toFixed(2)),
    }
  })
}

export function DoctorPatientMonitoringPage() {
  const { patientId = '' } = useParams()

  const [days, setDays] = useState<7 | 14 | 30>(7)
  const [data, setData] = useState<PatientHealthMonitoringData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const reloadMonitoring = useCallback(
    async (targetDays: 7 | 14 | 30, background = true) => {
      if (!patientId) return
      if (background) setIsRefreshing(true)
      else setIsLoading(true)
      setErrorMessage(null)

      try {
        const response = await doctorService.getPatientMonitoring(patientId, targetDays)
        if (response.success && response.data) {
          setData(response.data)
        } else {
          throw new Error(response.message || 'Unable to load monitoring trends.')
        }
      } catch (error) {
        setErrorMessage(getErrorMessage(error, 'Failed to fetch patient health monitoring data.'))
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [patientId],
  )

  useEffect(() => {
    if (!patientId) return
    let active = true
    doctorService
      .getPatientMonitoring(patientId, days)
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setData(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load monitoring trends.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch patient health monitoring data.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [patientId, days])

  const sysPoints = useMemo(() => normalizeMmHgSeries(data?.systolicTrends ?? []), [data?.systolicTrends])
  const diaPoints = useMemo(() => normalizeMmHgSeries(data?.diastolicTrends ?? []), [data?.diastolicTrends])
  const xLabels = useMemo(
    () => (data?.systolicTrends ?? []).map((_, idx) => `#${idx + 1}`),
    [data?.systolicTrends],
  )

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Link to={`/doctor/patients/${encodeURIComponent(patientId)}`}>
          <Button size="sm" variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to Patient History
          </Button>
        </Link>
      </div>

      <PageHeader
        eyebrow={`${data?.patientIdText || `Patient #${patientId}`} · ${sanitizeDisplayText(data?.gestationalAge)}`}
        title={`${data?.patientName || 'Patient'} — Health Monitoring`}
        subtitle={sanitizeDisplayText(data?.dueDateText)}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Tabs
              tabs={[
                { id: '7', label: '7 Days' },
                { id: '14', label: '14 Days' },
                { id: '30', label: '30 Days' },
              ]}
              activeId={String(days)}
              onChange={(id) => setDays(Number(id) as 7 | 14 | 30)}
            />
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
              onClick={() => void reloadMonitoring(days, true)}
              disabled={isRefreshing}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void reloadMonitoring(days, true)} />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Latest Blood Pressure"
          value={
            data?.latestSystolic && data?.latestDiastolic
              ? `${data.latestSystolic}/${data.latestDiastolic}`
              : '--/--'
          }
          meta={data?.bpReadingTime ? `mmHg · ${data.bpReadingTime}` : 'mmHg'}
          tone="rose"
          icon={<HeartPulse className="h-5 w-5" />}
        />

        <StatCard
          label="Latest Weight"
          value={data?.latestWeightKg ? `${data.latestWeightKg} kg` : '--'}
          meta={data?.weightReadingTime ? `Recorded at ${data.weightReadingTime}` : 'No recent reading'}
          tone="purple"
          icon={<Scale className="h-5 w-5" />}
        />

        <StatCard
          label="Pulse Rate"
          value={data?.pulse ? `${data.pulse} bpm` : '--'}
          meta="Resting heart rate"
          tone="mint"
          icon={<Activity className="h-5 w-5" />}
        />

        <StatCard
          label="Temperature"
          value={data?.temperature ? `${data.temperature} ${data.temperatureUnit || '°C'}` : '--'}
          meta="Oral measurement"
          tone="amber"
          icon={<Thermometer className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader
            title="Blood Pressure Trend"
            subtitle={`Last ${data?.systolicTrends.length ?? 0} readings (${days}-day window)`}
            action={<Badge tone="rose">mmHg</Badge>}
          />
          <NormalizedTrendChart
            xAxisLabels={xLabels}
            yAxisLabels={['180', '145', '110', '75', '50']}
            series={[
              { id: 'sys', label: 'Systolic (mmHg)', color: '#c04b76', points: sysPoints },
              { id: 'dia', label: 'Diastolic (mmHg)', color: '#6e4f76', points: diaPoints },
            ]}
          />
        </Card>

        <Card>
          <CardHeader
            title="Reported Symptoms & Notes"
            subtitle="Recent patient-logged clinical context"
          />
          <div className="space-y-4">
            <div className="rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/50 p-4 dark:border-[#342a3d] dark:bg-[#241e2c]">
              <p className="text-xs font-bold text-momora-muted uppercase dark:text-[#9c8ea7]">
                Latest Symptom
              </p>
              <p className="mt-1.5 text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                {sanitizeDisplayText(data?.latestSymptom, 'No recent symptoms reported')}
              </p>
            </div>

            {data?.additionalVitalsText && (
              <div className="rounded-xl border border-momora-border-subtle p-4 dark:border-[#342a3d]">
                <p className="text-xs font-bold text-momora-muted uppercase dark:text-[#9c8ea7]">
                  Additional Clinical Notes
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-momora-subtitle dark:text-[#c7bccd]">
                  {sanitizeDisplayText(data.additionalVitalsText)}
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
