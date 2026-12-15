import { useState, type FormEvent } from 'react'
import { Activity, AlertTriangle, CheckCircle2, HeartPulse, RotateCcw } from 'lucide-react'
import { Badge, Button, Card, CardHeader, ErrorBanner, Input, PageHeader, type BadgeTone } from '@/components'
import { useToast } from '@/hooks'
import { patientService } from '@/services'
import type { MaternalMlPredictionRequest, MaternalMlPredictionResponse } from '@/types'
import { cn, getErrorMessage } from '@/utils'

interface FormValues {
  age: string
  systolic_bp: string
  diastolic_bp: string
  blood_sugar: string
  body_temp: string
  heart_rate: string
}

type FieldKey = keyof FormValues

interface FieldSpec {
  key: FieldKey
  label: string
  placeholder: string
  hint: string
  minExclusive: number
  maxInclusive: number
  step: string
}

const INITIAL_VALUES: FormValues = {
  age: '',
  systolic_bp: '',
  diastolic_bp: '',
  blood_sugar: '',
  body_temp: '',
  heart_rate: '',
}

const FIELD_SPECS: FieldSpec[] = [
  {
    key: 'age',
    label: 'Age (years)',
    placeholder: 'e.g. 28',
    hint: 'Enter age between 1 and 120 years',
    minExclusive: 0,
    maxInclusive: 120,
    step: '1',
  },
  {
    key: 'systolic_bp',
    label: 'Systolic BP (mmHg)',
    placeholder: 'e.g. 120',
    hint: 'Upper blood pressure reading (1–300 mmHg)',
    minExclusive: 0,
    maxInclusive: 300,
    step: 'any',
  },
  {
    key: 'diastolic_bp',
    label: 'Diastolic BP (mmHg)',
    placeholder: 'e.g. 80',
    hint: 'Lower blood pressure reading (1–200 mmHg)',
    minExclusive: 0,
    maxInclusive: 200,
    step: 'any',
  },
  {
    key: 'blood_sugar',
    label: 'Blood Sugar (mmol/L)',
    placeholder: 'e.g. 7.0',
    hint: 'Blood glucose level (0.1–100 mmol/L)',
    minExclusive: 0,
    maxInclusive: 100,
    step: 'any',
  },
  {
    key: 'body_temp',
    label: 'Body Temperature (°F)',
    placeholder: 'e.g. 98.0',
    hint: 'Body temperature reading (up to 120)',
    minExclusive: 0,
    maxInclusive: 120,
    step: 'any',
  },
  {
    key: 'heart_rate',
    label: 'Heart Rate (bpm)',
    placeholder: 'e.g. 76',
    hint: 'Resting pulse rate (1–300 bpm)',
    minExclusive: 0,
    maxInclusive: 300,
    step: 'any',
  },
]

const EXPERIMENTAL_DISCLAIMER =
  'Experimental ML demonstration only. This result is not a medical diagnosis or clinically validated risk assessment. Consult a qualified healthcare professional.'

const CATEGORY_DISPLAY: Record<string, { label: string; tone: BadgeTone; barClass: string }> = {
  'low risk': {
    label: 'Low Risk',
    tone: 'mint',
    barClass: 'bg-momora-mint-text dark:bg-[#6ee7b7]',
  },
  'mid risk': {
    label: 'Mid Risk',
    tone: 'amber',
    barClass: 'bg-[#d97706] dark:bg-[#fbbf24]',
  },
  'high risk': {
    label: 'High Risk',
    tone: 'danger',
    barClass: 'bg-[#d32f2f] dark:bg-[#f87171]',
  },
}

function formatCategoryLabel(raw: string): { label: string; tone: BadgeTone } {
  const normalized = raw.trim().toLowerCase()
  const mapped = CATEGORY_DISPLAY[normalized]
  if (mapped) return { label: mapped.label, tone: mapped.tone }

  const titleCased = raw
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
  return { label: titleCased || 'Unknown', tone: 'purple' }
}

function validateForm(values: FormValues): {
  payload?: MaternalMlPredictionRequest
  errors: Partial<Record<FieldKey, string>>
} {
  const errors: Partial<Record<FieldKey, string>> = {}
  const parsed: Partial<Record<FieldKey, number>> = {}

  for (const spec of FIELD_SPECS) {
    const raw = values[spec.key].trim()
    if (!raw) {
      errors[spec.key] = `${spec.label.split(' (')[0]} is required.`
      continue
    }
    const num = Number(raw)
    if (!Number.isFinite(num) || num <= spec.minExclusive || num > spec.maxInclusive) {
      errors[spec.key] = `Enter a value greater than ${spec.minExclusive} and at most ${spec.maxInclusive}.`
      continue
    }
    parsed[spec.key] = num
  }

  if (
    parsed.systolic_bp !== undefined &&
    parsed.diastolic_bp !== undefined &&
    parsed.diastolic_bp >= parsed.systolic_bp
  ) {
    errors.diastolic_bp = 'Diastolic BP must be lower than Systolic BP.'
  }

  if (Object.keys(errors).length > 0) {
    return { errors }
  }

  return {
    errors: {},
    payload: {
      age: parsed.age!,
      systolic_bp: parsed.systolic_bp!,
      diastolic_bp: parsed.diastolic_bp!,
      blood_sugar: parsed.blood_sugar!,
      body_temp: parsed.body_temp!,
      heart_rate: parsed.heart_rate!,
    },
  }
}

export function MaternalMlAssessmentPage() {
  const { showToast } = useToast()

  const [values, setValues] = useState<FormValues>(INITIAL_VALUES)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [result, setResult] = useState<MaternalMlPredictionResponse | null>(null)

  const handleFieldChange = (key: FieldKey, nextValue: string) => {
    setValues((prev) => ({ ...prev, [key]: nextValue }))
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }))
    }
    if (apiError) {
      setApiError(null)
    }
  }

  const handleReset = () => {
    setValues(INITIAL_VALUES)
    setFieldErrors({})
    setApiError(null)
    setResult(null)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const { payload, errors } = validateForm(values)

    if (!payload) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setApiError(null)
    setIsSubmitting(true)

    try {
      const response = await patientService.predictMaternalRisk(payload)
      setResult(response)
      showToast({
        tone: 'success',
        title: 'Assessment complete',
        description: `Estimated category: ${formatCategoryLabel(response.estimated_category).label}`,
      })
    } catch (error) {
      const message = getErrorMessage(
        error,
        'Unable to run Maternal Health ML Assessment right now.',
      )
      setApiError(message)
      setResult(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const categoryInfo = result ? formatCategoryLabel(result.estimated_category) : null
  const probabilityEntries = result
    ? Object.entries(result.probabilities ?? {}).sort((a, b) => b[1] - a[1])
    : []

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Experimental Predictive Screening"
        title="Maternal Health ML Assessment"
        subtitle="Enter current maternal vitals to run an experimental machine learning category estimate."
      />

      {apiError && <ErrorBanner message={apiError} />}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <Card>
          <CardHeader
            title="Vital Measurements Input"
            subtitle="All six measurements are validated before sending to the prediction service"
          />

          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {FIELD_SPECS.map((spec) => (
                <Input
                  key={spec.key}
                  type="number"
                  step={spec.step}
                  inputMode="decimal"
                  label={spec.label}
                  placeholder={spec.placeholder}
                  hint={spec.hint}
                  error={fieldErrors[spec.key]}
                  value={values[spec.key]}
                  disabled={isSubmitting}
                  onChange={(e) => handleFieldChange(spec.key, e.target.value)}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                type="submit"
                isLoading={isSubmitting}
                leftIcon={<Activity className="h-4 w-4" />}
              >
                {isSubmitting ? 'Analyzing Measurements...' : 'Run ML Assessment'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isSubmitting}
                leftIcon={<RotateCcw className="h-4 w-4" />}
                onClick={handleReset}
              >
                Reset
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Prediction Result"
              subtitle={result ? result.model : 'Estimated risk category & model probabilities'}
            />

            {isSubmitting ? (
              <div className="space-y-3 py-4">
                <div className="flex items-center gap-2.5 text-sm font-medium text-momora-purple dark:text-[#d4b3dc]">
                  <HeartPulse className="h-4 w-4 animate-pulse" />
                  <span>Computing maternal ML assessment...</span>
                </div>
                <div className="h-20 animate-pulse rounded-xl bg-momora-surface-subtle dark:bg-[#28212f]" />
                <div className="h-24 animate-pulse rounded-xl bg-momora-surface-subtle dark:bg-[#28212f]" />
              </div>
            ) : result && categoryInfo ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/60 p-4 dark:border-[#342a3d] dark:bg-[#241e2c]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-momora-muted dark:text-[#a69cad]">
                      Estimated Category
                    </p>
                    <p className="mt-1 text-2xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
                      {categoryInfo.label}
                    </p>
                  </div>
                  <Badge tone={categoryInfo.tone} dot className="px-3 py-1 text-sm">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {categoryInfo.label}
                  </Badge>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-momora-muted dark:text-[#a69cad]">
                    Model Output Probabilities
                  </p>
                  <div className="space-y-2.5">
                    {probabilityEntries.map(([key, value]) => {
                      const info = formatCategoryLabel(key)
                      const barClass =
                        CATEGORY_DISPLAY[key.trim().toLowerCase()]?.barClass ??
                        'bg-momora-purple dark:bg-[#d4b3dc]'
                      const pct = Math.max(0, Math.min(100, value * 100))
                      return (
                        <div key={key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-momora-purple-text dark:text-[#ede7ef]">
                              {info.label}
                            </span>
                            <span className="tabular-nums text-momora-muted dark:text-[#b4a7be]">
                              {pct.toFixed(1)}% ({value.toFixed(4)})
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-momora-surface-subtle dark:bg-[#2c2533]">
                            <div
                              className={cn('h-full rounded-full transition-all duration-300', barClass)}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-momora-border p-6 text-center dark:border-[#3d3245]">
                <Activity className="mx-auto h-7 w-7 text-momora-purple/75 dark:text-[#d4b3dc]" />
                <p className="mt-2 text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                  No assessment run yet
                </p>
                <p className="mt-1 text-xs text-momora-muted dark:text-[#a69cad]">
                  Enter all six vital readings on the left and click Run ML Assessment to view
                  estimated probabilities.
                </p>
              </div>
            )}
          </Card>

          <Card className="border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-[#2b2318]">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-900 dark:text-amber-300">
                  Clinical Notice
                </p>
                <p className="text-xs leading-relaxed text-amber-900/90 dark:text-amber-100/90">
                  {EXPERIMENTAL_DISCLAIMER}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
