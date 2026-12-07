import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { HeartPulse, PlusCircle, RefreshCw } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorBanner,
  Input,
  NormalizedTrendChart,
  PageHeader,
} from '@/components'
import { useToast } from '@/hooks'
import { patientService } from '@/services'
import type { BloodPressureData } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

export function BloodPressurePage() {
  const { showToast } = useToast()

  const [data, setData] = useState<BloodPressureData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [systolic, setSystolic] = useState('')
  const [diastolic, setDiastolic] = useState('')
  const [pulse, setPulse] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)

  const refreshData = useCallback(async (background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await patientService.getBloodPressure()
      if (response.success && response.data) {
        setData(response.data)
      } else {
        throw new Error(response.message || 'Unable to load blood pressure logs.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch blood pressure history.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    patientService
      .getBloodPressure()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setData(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load blood pressure logs.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch blood pressure history.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const sysNum = Number(systolic)
    const diaNum = Number(diastolic)
    const pulseNum = pulse.trim() ? Number(pulse) : undefined

    if (!Number.isInteger(sysNum) || sysNum < 50 || sysNum > 250) {
      setFieldError('Systolic pressure must be between 50 and 250 mmHg.')
      return
    }
    if (!Number.isInteger(diaNum) || diaNum < 30 || diaNum > 160) {
      setFieldError('Diastolic pressure must be between 30 and 160 mmHg.')
      return
    }
    if (sysNum <= diaNum) {
      setFieldError('Systolic pressure should be higher than diastolic pressure.')
      return
    }
    if (pulseNum !== undefined && (!Number.isInteger(pulseNum) || pulseNum < 35 || pulseNum > 220)) {
      setFieldError('Pulse must be between 35 and 220 bpm.')
      return
    }

    setFieldError(null)
    setIsSaving(true)

    try {
      const response = await patientService.saveBloodPressure(sysNum, diaNum, pulseNum)
      if (response.success) {
        setSystolic('')
        setDiastolic('')
        setPulse('')
        await refreshData(true)
        showToast({
          tone: 'success',
          title: 'Reading saved',
          description: `Logged ${sysNum}/${diaNum} mmHg.`,
        })
      } else {
        setFieldError(response.message || 'Could not log blood pressure reading.')
      }
    } catch (error) {
      setFieldError(getErrorMessage(error, 'Failed to save blood pressure reading.'))
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vitals Tracker"
        title="Blood Pressure Tracker"
        subtitle="Log systolic/diastolic readings with optional pulse rate and review recent trends."
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
            onClick={() => void refreshData(true)}
            disabled={isRefreshing}
          >
            Refresh
          </Button>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshData(true)} />
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-momora-border-subtle pb-4 dark:border-[#2e2536]">
            <div>
              <p className="text-xs font-semibold text-momora-muted uppercase dark:text-[#9c8ea7]">
                Latest Reading
              </p>
              <p className="mt-1 text-3xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {data?.currentReadingText || '-- / -- mmHg'}
              </p>
              <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                {sanitizeDisplayText(data?.timestampText, 'No reading recorded yet')}
              </p>
            </div>
            <Badge tone="rose">
              <HeartPulse className="mr-1 h-3.5 w-3.5" />
              Last 7 entries
            </Badge>
          </div>

          <NormalizedTrendChart
            xAxisLabels={data?.xAxisLabels ?? []}
            yAxisLabels={data?.yAxisLabels ?? []}
            series={[
              {
                id: 'systolic',
                label: 'Systolic (mmHg)',
                color: '#c04b76',
                points: data?.systolicPointsNormalized ?? [],
              },
              {
                id: 'diastolic',
                label: 'Diastolic (mmHg)',
                color: '#6e4f76',
                points: data?.diastolicPointsNormalized ?? [],
              },
            ]}
          />
        </Card>

        <Card>
          <CardHeader
            title="Log New Reading"
            subtitle="Record blood pressure measured at rest"
          />
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Systolic (Upper)"
                type="number"
                min={50}
                max={250}
                placeholder="118"
                value={systolic}
                onChange={(e) => {
                  setSystolic(e.target.value)
                  setFieldError(null)
                }}
                required
              />
              <Input
                label="Diastolic (Lower)"
                type="number"
                min={30}
                max={160}
                placeholder="76"
                value={diastolic}
                onChange={(e) => {
                  setDiastolic(e.target.value)
                  setFieldError(null)
                }}
                required
              />
            </div>

            <Input
              label="Pulse Rate (Optional, bpm)"
              type="number"
              min={35}
              max={220}
              placeholder="78"
              value={pulse}
              onChange={(e) => {
                setPulse(e.target.value)
                setFieldError(null)
              }}
            />

            {fieldError && <ErrorBanner message={fieldError} />}

            <div className="rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/60 p-3 text-xs text-momora-muted dark:border-[#342a3d] dark:bg-[#241e2c] dark:text-[#b4a7be]">
              Seek urgent clinical assessment if readings reach 140/90 mmHg or higher with severe headache or vision changes.
            </div>

            <Button
              type="submit"
              fullWidth
              isLoading={isSaving}
              leftIcon={isSaving ? undefined : <PlusCircle className="h-4 w-4" />}
            >
              Save Blood Pressure Reading
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
