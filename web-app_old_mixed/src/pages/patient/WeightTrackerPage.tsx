import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { PlusCircle, RefreshCw, Scale } from 'lucide-react'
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
  Tabs,
} from '@/components'
import { useToast } from '@/hooks'
import { patientService } from '@/services'
import type { WeightTrackerData } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

export function WeightTrackerPage() {
  const { showToast } = useToast()

  const [data, setData] = useState<WeightTrackerData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [activeRange, setActiveRange] = useState('4 weeks')
  const [weightInput, setWeightInput] = useState('')
  const [dateInput, setDateInput] = useState(() => new Date().toISOString().slice(0, 10))
  const [fieldError, setFieldError] = useState<string | null>(null)

  const refreshData = useCallback(async (background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await patientService.getWeight()
      if (response.success && response.data) {
        setData(response.data)
      } else {
        throw new Error(response.message || 'Unable to load weight logs.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch weight tracker history.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    patientService
      .getWeight()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setData(response.data)
          if (response.data.timeRangeTabs.length > 0) {
            setActiveRange(response.data.timeRangeTabs[0])
          }
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load weight logs.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch weight tracker history.'))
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
    const num = Number(weightInput)
    if (!Number.isFinite(num) || num < 30 || num > 250) {
      setFieldError('Enter a realistic maternal weight between 30.0 and 250.0 kg.')
      return
    }
    if (!dateInput) {
      setFieldError('Select the measurement date.')
      return
    }

    setFieldError(null)
    setIsSaving(true)
    try {
      const response = await patientService.saveWeight(num.toFixed(1), dateInput)
      if (response.success) {
        setWeightInput('')
        await refreshData(true)
        showToast({
          tone: 'success',
          title: 'Weight saved',
          description: `Logged ${num.toFixed(1)} kg.`,
        })
      } else {
        setFieldError(response.message || 'Could not log weight measurement.')
      }
    } catch (error) {
      setFieldError(getErrorMessage(error, 'Failed to save weight measurement.'))
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const tabs = (data?.timeRangeTabs.length ? data.timeRangeTabs : ['4 weeks', 'Pregnancy']).map(
    (label) => ({ id: label, label }),
  )
  const totalPoints = data?.chartPointsNormalized.length ?? 0
  const sliceCount = activeRange === '4 weeks' && totalPoints > 4 ? 4 : totalPoints
  const slicedX = (data?.xAxisLabels ?? []).slice(-sliceCount)
  const slicedPoints = (data?.chartPointsNormalized ?? []).slice(-sliceCount)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vitals Tracker"
        title="Weight Tracker"
        subtitle="Track maternal weight progression relative to your baseline and review trends."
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
                Current Maternal Weight
              </p>
              <p className="mt-1 text-3xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {data?.currentWeightKg ? `${data.currentWeightKg} kg` : '-- kg'}
              </p>
              {data?.baselineDeltaText && (
                <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                  {sanitizeDisplayText(data.baselineDeltaText)}
                </p>
              )}
              {data?.lastReadingText && (
                <p className="mt-1 text-xs font-medium text-momora-purple dark:text-[#d4b3dc]">
                  {sanitizeDisplayText(data.lastReadingText)}
                </p>
              )}
            </div>

            <Tabs tabs={tabs} activeId={activeRange} onChange={setActiveRange} />
          </div>

          <NormalizedTrendChart
            xAxisLabels={slicedX}
            yAxisLabels={data?.yAxisLabels ?? []}
            series={[
              {
                id: 'weight',
                label: 'Weight (kg)',
                color: '#6e4f76',
                points: slicedPoints,
              },
            ]}
          />
        </Card>

        <Card>
          <CardHeader
            title="Log Weight"
            subtitle="Record your morning weight in kilograms"
            action={
              <Badge tone="mint">
                <Scale className="mr-1 h-3.5 w-3.5" />
                kg
              </Badge>
            }
          />
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <Input
              label="Weight (kg)"
              type="number"
              step="0.1"
              min={30}
              max={250}
              placeholder="64.5"
              value={weightInput}
              onChange={(e) => {
                setWeightInput(e.target.value)
                setFieldError(null)
              }}
              required
            />

            <Input
              label="Date"
              type="date"
              value={dateInput}
              onChange={(e) => {
                setDateInput(e.target.value)
                setFieldError(null)
              }}
              required
            />

            {fieldError && <ErrorBanner message={fieldError} />}

            <Button
              type="submit"
              fullWidth
              isLoading={isSaving}
              leftIcon={isSaving ? undefined : <PlusCircle className="h-4 w-4" />}
            >
              Save Weight Entry
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
