import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, PlusCircle, RefreshCw, Sparkles, Thermometer } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorBanner,
  Input,
  PageHeader,
  type BadgeTone,
} from '@/components'
import { useToast } from '@/hooks'
import { patientService } from '@/services'
import type { SymptomEntryData, SymptomSeverity } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

const SEVERITIES: { value: SymptomSeverity; label: string; tone: BadgeTone }[] = [
  { value: 'MILD', label: 'Mild', tone: 'mint' },
  { value: 'MODERATE', label: 'Moderate', tone: 'amber' },
  { value: 'SEVERE', label: 'Severe', tone: 'danger' },
]

export function SymptomLoggerPage() {
  const { showToast } = useToast()

  const [data, setData] = useState<SymptomEntryData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [symptomName, setSymptomName] = useState('')
  const [severity, setSeverity] = useState<SymptomSeverity>('MILD')
  const [startedText, setStartedText] = useState('Just now')
  const [durationText, setDurationText] = useState('About 20 min')
  const [latestGuidance, setLatestGuidance] = useState<string>('')
  const [formError, setFormError] = useState<string | null>(null)

  const syncFromResponse = useCallback((entry: SymptomEntryData) => {
    setData(entry)
    setSymptomName((prev) => prev || entry.symptomName || entry.availableSymptoms[0] || '')
    setLatestGuidance(entry.aiGuidanceText || '')
  }, [])

  const refreshData = useCallback(
    async (background = true) => {
      if (background) setIsRefreshing(true)
      else setIsLoading(true)
      setErrorMessage(null)

      try {
        const response = await patientService.getSymptoms()
        if (response.success && response.data) {
          syncFromResponse(response.data)
        } else {
          throw new Error(response.message || 'Unable to load symptom logs.')
        }
      } catch (error) {
        setErrorMessage(getErrorMessage(error, 'Failed to fetch symptom data.'))
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [syncFromResponse],
  )

  useEffect(() => {
    let active = true
    patientService
      .getSymptoms()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          syncFromResponse(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load symptom logs.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch symptom data.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [syncFromResponse])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!symptomName.trim()) {
      setFormError('Please select or enter a symptom.')
      return
    }
    setFormError(null)
    setIsSaving(true)

    try {
      const response = await patientService.saveSymptom({
        symptomName: symptomName.trim(),
        severity,
        startedText: startedText.trim() || 'Just now',
        durationText: durationText.trim() || 'About 20 min',
      })

      if (response.success) {
        if (response.aiGuidance) {
          setLatestGuidance(response.aiGuidance)
        }
        await refreshData(true)
        showToast({
          tone: severity === 'SEVERE' ? 'info' : 'success',
          title: 'Symptom logged',
          description: `${symptomName.trim()} (${severity.toLowerCase()}) recorded.`,
        })
      } else {
        setFormError(response.message || 'Could not log symptom.')
      }
    } catch (error) {
      setFormError(getErrorMessage(error, 'Failed to log symptom.'))
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const latestSeverityMeta = SEVERITIES.find((s) => s.value === data?.severity) ?? SEVERITIES[0]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vitals Tracker"
        title="Symptom Logger"
        subtitle="Log pregnancy symptoms with severity and receive tailored clinical educational guidance."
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

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <Card>
          <CardHeader
            title="Log Current Symptom"
            subtitle="Pick a common symptom or type your own"
          />

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            <div>
              <p className="mb-2 text-xs font-semibold text-momora-subtitle dark:text-[#c7bccd]">
                Quick Select
              </p>
              <div className="flex flex-wrap gap-2">
                {(data?.availableSymptoms ?? []).map((item) => {
                  const selected = symptomName.trim() === item
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setSymptomName(item)
                        setFormError(null)
                      }}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                        selected
                          ? 'border-momora-purple bg-momora-purple text-white dark:border-[#d4b3dc] dark:bg-[#d4b3dc] dark:text-[#1f1a24]'
                          : 'border-momora-border-subtle bg-white text-momora-subtitle hover:border-momora-purple/40 dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#c7bccd]',
                      )}
                    >
                      {item}
                    </button>
                  )
                })}
              </div>
            </div>

            <Input
              label="Symptom Name"
              value={symptomName}
              onChange={(e) => {
                setSymptomName(e.target.value)
                setFormError(null)
              }}
              placeholder="e.g., Heartburn after meals"
              required
            />

            <div>
              <p className="mb-2 text-xs font-semibold text-momora-subtitle dark:text-[#c7bccd]">
                Severity
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {SEVERITIES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setSeverity(option.value)}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-xs font-bold transition',
                      severity === option.value
                        ? 'border-momora-purple bg-momora-lavender-bg text-momora-purple-dark dark:border-[#d4b3dc] dark:bg-[#3b2745] dark:text-[#f1e7f5]'
                        : 'border-momora-border-subtle bg-white text-momora-muted hover:text-momora-purple-text dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#b4a7be]',
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="When Did It Start?"
                value={startedText}
                onChange={(e) => setStartedText(e.target.value)}
                placeholder="e.g., Just now, Today 09:00"
              />
              <Input
                label="Duration"
                value={durationText}
                onChange={(e) => setDurationText(e.target.value)}
                placeholder="e.g., About 20 min"
              />
            </div>

            {formError && <ErrorBanner message={formError} />}

            <Button
              type="submit"
              fullWidth
              isLoading={isSaving}
              leftIcon={isSaving ? undefined : <PlusCircle className="h-4 w-4" />}
            >
              Log Symptom &amp; Get Guidance
            </Button>
          </form>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Latest Recorded Symptom"
              subtitle="Most recent entry shared with your care overview"
              action={<Badge tone={latestSeverityMeta.tone}>{latestSeverityMeta.label}</Badge>}
            />
            <div className="space-y-3 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/50 p-4 dark:border-[#342a3d] dark:bg-[#241e2c]">
              <div className="flex items-center gap-2.5">
                <Thermometer className="h-5 w-5 text-momora-rose" />
                <p className="text-base font-bold text-momora-purple-text dark:text-[#ede7ef]">
                  {data?.symptomName || 'No symptom logged'}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-momora-muted dark:text-[#b4a7be]">
                <span>Started: {sanitizeDisplayText(data?.startedText, '--')}</span>
                <span>Duration: {sanitizeDisplayText(data?.durationText, '--')}</span>
              </div>
            </div>
          </Card>

          <Card className="border-[#eadce8] bg-[#fdf8fb] dark:border-[#3e2e44] dark:bg-[#241c29]">
            <CardHeader
              title="Educational Care Guidance"
              subtitle="Tailored self-care note from Momora AI"
              action={<Sparkles className="h-4 w-4 text-momora-purple dark:text-[#d4b3dc]" />}
            />
            <p className="text-sm leading-relaxed text-momora-purple-text dark:text-[#ede7ef]">
              {sanitizeDisplayText(
                latestGuidance || data?.aiGuidanceText,
                'Log a symptom to receive educational self-care guidance.',
              )}
            </p>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#fde4c2] bg-[#fef8ed] p-3 text-xs text-[#92400e] dark:border-[#4e3c27] dark:bg-[#2a2016] dark:text-[#fbbf24]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Educational guidance only. Seek immediate medical care for severe pain, heavy bleeding, decreased fetal movement, or severe headaches.
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link to="/patient/doctor-advice">
                <Button size="sm" variant="secondary">
                  Contact My Doctor
                </Button>
              </Link>
              <Link to="/patient/ai-chat">
                <Button size="sm" variant="outline" leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                  Ask AI Companion
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
