import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Baby, Calendar, MapPin, Save, Stethoscope } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorBanner,
  Input,
  PageHeader,
} from '@/components'
import { useToast } from '@/hooks'
import { patientService } from '@/services'
import type { PregnancyDetailsData } from '@/types'
import {
  calculatePregnancyMetrics,
  getErrorMessage,
  sanitizeDisplayText,
  syncPregnancyDetailsWithAndroid,
} from '@/utils'

export function PregnancyDetailsPage() {
  const { showToast } = useToast()

  const [details, setDetails] = useState<PregnancyDetailsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [lmpInput, setLmpInput] = useState('')
  const [eddInput, setEddInput] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const syncForm = useCallback((data: PregnancyDetailsData) => {
    const { details: syncedDetails, metrics } = syncPregnancyDetailsWithAndroid(data)
    setDetails(syncedDetails)
    setLmpInput(metrics.lmpIso)
    setEddInput(metrics.eddIso)
  }, [])

  const reload = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const response = await patientService.getPregnancyDetails()
      if (response.success && response.data) {
        syncForm(response.data)
      } else {
        throw new Error(response.message || 'Unable to load pregnancy details.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch pregnancy details.'))
    } finally {
      setIsLoading(false)
    }
  }, [syncForm])

  useEffect(() => {
    let active = true
    patientService
      .getPregnancyDetails()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          syncForm(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load pregnancy details.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch pregnancy details.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [syncForm])

  const handleLmpChange = (nextLmp: string) => {
    setLmpInput(nextLmp)
    setFormError(null)
    if (nextLmp) {
      const metrics = calculatePregnancyMetrics(nextLmp, '')
      setEddInput(metrics.eddIso)
      setDetails((prev) =>
        prev
          ? {
              ...prev,
              trimesterText: metrics.trimesterText,
              gestationalAgeText: metrics.gestationalAgeText,
              countdownText: metrics.countdownText,
              estimatedDueDate: metrics.eddFormatted,
              lastMenstrualPeriod: metrics.lmpFormatted,
            }
          : prev,
      )
    }
  }

  const handleEddChange = (nextEdd: string) => {
    setEddInput(nextEdd)
    setFormError(null)
    if (nextEdd) {
      const metrics = calculatePregnancyMetrics('', nextEdd)
      setLmpInput(metrics.lmpIso)
      setDetails((prev) =>
        prev
          ? {
              ...prev,
              trimesterText: metrics.trimesterText,
              gestationalAgeText: metrics.gestationalAgeText,
              countdownText: metrics.countdownText,
              estimatedDueDate: metrics.eddFormatted,
              lastMenstrualPeriod: metrics.lmpFormatted,
            }
          : prev,
      )
    }
  }

  const handleCalculateEddFromLmp = () => {
    if (!lmpInput) {
      setFormError('Select Last Menstrual Period first to calculate Estimated Due Date.')
      return
    }
    const metrics = calculatePregnancyMetrics(lmpInput, '')
    setEddInput(metrics.eddIso)
    setFormError(null)
  }

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    if (!eddInput && !lmpInput) {
      setFormError('Enter an Estimated Due Date or Last Menstrual Period.')
      return
    }
    setFormError(null)
    setIsSaving(true)

    try {
      const response = await patientService.savePregnancyDetails(eddInput, lmpInput)
      if (response.success) {
        await reload()
        showToast({
          tone: 'success',
          title: 'Pregnancy dates updated',
          description: 'Your due date and LMP timeline are synced with your dashboard.',
        })
      } else {
        setFormError(response.message || 'Could not save pregnancy details.')
      }
    } catch (error) {
      setFormError(getErrorMessage(error, 'Unable to update pregnancy dates.'))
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
        eyebrow="Maternal Timeline"
        title="Pregnancy Details"
        subtitle="Review your trimester progress, due date countdown, assigned doctor, and upcoming visit."
        actions={
          <Link to="/patient/baby-development">
            <Button size="sm" variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Baby Development
            </Button>
          </Link>
        }
      />

      {errorMessage && <ErrorBanner message={errorMessage} onRetry={() => void reload()} />}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <Card className="border-[#eadce8] bg-gradient-to-br from-[#fdf8fb] via-white to-[#f6eff9] dark:border-[#3b2f45] dark:from-[#231b29] dark:via-[#1e1a24] dark:to-[#271e2f]">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="purple">{details?.trimesterText || 'PREGNANCY TIMELINE'}</Badge>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-momora-purple-text sm:text-3xl dark:text-[#ede7ef]">
                  {sanitizeDisplayText(details?.gestationalAgeText, 'Gestational week recorded')}
                </h2>
                <p className="mt-1 text-sm text-momora-muted dark:text-[#b4a7be]">
                  {sanitizeDisplayText(details?.countdownText)}
                </p>
              </div>

              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <div className="rounded-xl border border-momora-border-subtle bg-white/85 p-3.5 dark:border-[#342a3d] dark:bg-[#1a1620]/80">
                  <p className="text-[11px] font-semibold text-momora-muted uppercase dark:text-[#9c8ea7]">
                    Estimated Due Date
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                    <Baby className="h-4 w-4 text-momora-rose" />
                    {details?.estimatedDueDate || '--'}
                  </p>
                </div>

                <div className="rounded-xl border border-momora-border-subtle bg-white/85 p-3.5 dark:border-[#342a3d] dark:bg-[#1a1620]/80">
                  <p className="text-[11px] font-semibold text-momora-muted uppercase dark:text-[#9c8ea7]">
                    Last Menstrual Period
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                    <Calendar className="h-4 w-4 text-momora-purple" />
                    {details?.lastMenstrualPeriod || '--'}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Care Team & Next Visit"
              subtitle="Clinician assignment and upcoming scheduled check-up"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-momora-border-subtle p-4 dark:border-[#342a3d]">
                <div className="flex items-center gap-2.5 text-momora-purple dark:text-[#d4b3dc]">
                  <Stethoscope className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase">Assigned Doctor</span>
                </div>
                <p className="mt-2 text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                  {details?.assignedDoctorName || '--'}
                </p>
                <p className="mt-0.5 text-xs text-momora-muted dark:text-[#b4a7be]">
                  {sanitizeDisplayText(details?.assignedDoctorSpecialty)}
                </p>
              </div>

              <div className="rounded-xl border border-momora-border-subtle p-4 dark:border-[#342a3d]">
                <div className="flex items-center gap-2.5 text-momora-rose dark:text-[#e5a8c2]">
                  <MapPin className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase">Next Scheduled Visit</span>
                </div>
                <p className="mt-2 text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                  {sanitizeDisplayText(details?.nextVisitDate, 'Not scheduled')}
                </p>
                <p className="mt-0.5 text-xs text-momora-muted dark:text-[#b4a7be]">
                  {details?.nextVisitClinic || 'Momora Clinic'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <Link to="/patient/appointments">
                <Button size="sm" variant="secondary">
                  Manage Appointments
                </Button>
              </Link>
              <Link to="/patient/doctor-advice">
                <Button size="sm" variant="outline">
                  Contact My Doctor
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader
            title="Update Pregnancy Dates"
            subtitle="Adjust your LMP or Estimated Due Date (EDD)"
          />
          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            <Input
              label="Last Menstrual Period (LMP)"
              type="date"
              value={lmpInput}
              onChange={(e) => handleLmpChange(e.target.value)}
            />

            <div className="flex justify-end">
              <Button type="button" size="sm" variant="outline" onClick={handleCalculateEddFromLmp}>
                Calculate Due Date (+280 days)
              </Button>
            </div>

            <Input
              label="Estimated Due Date (EDD)"
              type="date"
              value={eddInput}
              onChange={(e) => handleEddChange(e.target.value)}
            />

            {formError && <ErrorBanner message={formError} />}

            <div className="border-t border-momora-border-subtle pt-4 dark:border-[#2e2536]">
              <Button
                type="submit"
                fullWidth
                isLoading={isSaving}
                leftIcon={isSaving ? undefined : <Save className="h-4 w-4" />}
              >
                Save Pregnancy Timeline
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
