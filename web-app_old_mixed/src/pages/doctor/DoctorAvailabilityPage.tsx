import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Clock, Copy, Plus, RefreshCw, Save, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  ErrorBanner,
  PageHeader,
} from '@/components'
import { useToast } from '@/hooks'
import { doctorService } from '@/services'
import type { DoctorAvailabilitySlot } from '@/types'
import { cn, getErrorMessage } from '@/utils'

const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const

const DEFAULT_WEEK_TEMPLATE: DoctorAvailabilitySlot[] = WEEKDAYS.map((weekday, idx) => ({
  weekday,
  startTime: '09:00',
  endTime: '17:00',
  slotMinutes: 30,
  isActive: idx < 5,
}))

export function DoctorAvailabilityPage() {
  const { showToast } = useToast()

  const [slots, setSlots] = useState<DoctorAvailabilitySlot[]>(DEFAULT_WEEK_TEMPLATE)
  const [doctorName, setDoctorName] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)

  const reloadAvailability = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const response = await doctorService.getAvailability()
      if (response.success && response.data) {
        setDoctorName(response.data.doctorName || '')
        const list = response.data.weeklyHours ?? response.data.availability ?? []
        setSlots(list.length > 0 ? list : DEFAULT_WEEK_TEMPLATE)
      } else {
        throw new Error(response.message || 'Unable to load availability.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch weekly availability.'))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    doctorService
      .getAvailability()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setDoctorName(response.data.doctorName || '')
          const list = response.data.weeklyHours ?? response.data.availability ?? []
          setSlots(list.length > 0 ? list : DEFAULT_WEEK_TEMPLATE)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load availability.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch weekly availability.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const updateSlotAt = (index: number, patch: Partial<DoctorAvailabilitySlot>) => {
    setValidationError(null)
    setSlots((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  }

  const addSlotForDay = (weekday: string) => {
    setValidationError(null)
    setSlots((prev) => [
      ...prev,
      {
        weekday,
        startTime: '09:00',
        endTime: '17:00',
        slotMinutes: 30,
        isActive: true,
      },
    ])
  }

  const removeSlotAt = (index: number) => {
    setValidationError(null)
    setSlots((prev) => prev.filter((_, i) => i !== index))
  }

  const copyMondayToWeekdays = () => {
    const monday = slots.find((s) => s.weekday === 'Monday')
    if (!monday) return
    setValidationError(null)
    setSlots((prev) =>
      prev.map((slot) =>
        ['Tuesday', 'Wednesday', 'Thursday', 'Friday'].includes(slot.weekday)
          ? {
              ...slot,
              startTime: monday.startTime,
              endTime: monday.endTime,
              slotMinutes: monday.slotMinutes,
              isActive: monday.isActive,
            }
          : slot,
      ),
    )
    showToast({
      tone: 'info',
      title: 'Monday hours applied',
      description: 'Copied Monday consultation window to Tuesday–Friday.',
    })
  }

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    for (const slot of slots) {
      if (slot.isActive && slot.startTime >= slot.endTime) {
        setValidationError(`${slot.weekday}: Start time must be earlier than end time.`)
        return
      }
      if (slot.slotMinutes < 10 || slot.slotMinutes > 120) {
        setValidationError(`${slot.weekday}: Slot duration must be between 10 and 120 minutes.`)
        return
      }
    }

    setValidationError(null)
    setIsSaving(true)

    try {
      const response = await doctorService.saveAvailability({ weeklyHours: slots })
      if (response.success) {
        showToast({
          tone: 'success',
          title: 'Availability saved',
          description: 'Your 7-day weekly consultation hours are updated.',
        })
        await reloadAvailability()
      } else {
        setValidationError(response.message || 'Could not save clinic hours.')
      }
    } catch (error) {
      setValidationError(getErrorMessage(error, 'Failed to update clinic availability.'))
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
        eyebrow={doctorName || 'Clinician Schedule'}
        title="Clinic Availability"
        subtitle="Configure active clinic days, consultation start/end hours, and appointment slot durations."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Copy className="h-4 w-4" />}
              onClick={copyMondayToWeekdays}
            >
              Copy Monday to Mon–Fri
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void reloadAvailability()}
            >
              Refresh
            </Button>
          </>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void reloadAvailability()} />
      )}

      <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
        {WEEKDAYS.map((day) => {
          const daySlots = slots
            .map((slot, idx) => ({ slot, idx }))
            .filter(({ slot }) => slot.weekday === day)

          const anyActive = daySlots.some(({ slot }) => slot.isActive)

          return (
            <Card key={day} padding="sm" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-momora-purple dark:text-[#d4b3dc]" />
                  <h2 className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                    {day}
                  </h2>
                  <Badge tone={anyActive ? 'mint' : 'neutral'}>
                    {anyActive ? 'Open' : 'Off'}
                  </Badge>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => addSlotForDay(day)}
                >
                  Add Window
                </Button>
              </div>

              {daySlots.length === 0 ? (
                <p className="text-xs text-momora-muted dark:text-[#9c8ea7]">
                  No windows configured for {day}. Click Add Window to set clinic hours.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {daySlots.map(({ slot, idx }) => (
                    <div
                      key={`${day}-${idx}`}
                      className={cn(
                        'grid items-center gap-3 rounded-xl border p-3 sm:grid-cols-[auto_1fr_1fr_1fr_auto]',
                        slot.isActive
                          ? 'border-momora-border-subtle bg-white dark:border-[#342a3d] dark:bg-[#221c29]'
                          : 'border-momora-border-subtle/70 bg-momora-surface-subtle/50 opacity-75 dark:border-[#2e2536] dark:bg-[#1a1620]',
                      )}
                    >
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                        <input
                          type="checkbox"
                          checked={slot.isActive}
                          onChange={(e) => updateSlotAt(idx, { isActive: e.target.checked })}
                          className="h-4 w-4 rounded accent-momora-purple"
                        />
                        Active
                      </label>

                      <div>
                        <span className="mb-1 block text-[11px] font-semibold text-momora-muted">
                          Start Time
                        </span>
                        <input
                          type="time"
                          value={slot.startTime}
                          disabled={!slot.isActive}
                          onChange={(e) => updateSlotAt(idx, { startTime: e.target.value })}
                          className="w-full rounded-xl border border-momora-border bg-white px-3 py-1.5 text-xs font-semibold text-momora-purple-text focus:outline-none dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#ede7ef]"
                        />
                      </div>

                      <div>
                        <span className="mb-1 block text-[11px] font-semibold text-momora-muted">
                          End Time
                        </span>
                        <input
                          type="time"
                          value={slot.endTime}
                          disabled={!slot.isActive}
                          onChange={(e) => updateSlotAt(idx, { endTime: e.target.value })}
                          className="w-full rounded-xl border border-momora-border bg-white px-3 py-1.5 text-xs font-semibold text-momora-purple-text focus:outline-none dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#ede7ef]"
                        />
                      </div>

                      <div>
                        <span className="mb-1 block text-[11px] font-semibold text-momora-muted">
                          Slot Duration
                        </span>
                        <select
                          value={slot.slotMinutes}
                          disabled={!slot.isActive}
                          onChange={(e) =>
                            updateSlotAt(idx, { slotMinutes: Number(e.target.value) })
                          }
                          className="w-full rounded-xl border border-momora-border bg-white px-3 py-1.5 text-xs font-semibold text-momora-purple-text focus:outline-none dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#ede7ef]"
                        >
                          <option value={15}>15 min</option>
                          <option value={20}>20 min</option>
                          <option value={30}>30 min</option>
                          <option value={45}>45 min</option>
                          <option value={60}>60 min</option>
                        </select>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`Remove ${day} window`}
                        onClick={() => removeSlotAt(idx)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#b71c1c] dark:text-[#f87171]" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )
        })}

        {validationError && <ErrorBanner message={validationError} />}

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={() => void reloadAvailability()}>
            Reset
          </Button>
          <Button
            type="submit"
            isLoading={isSaving}
            leftIcon={isSaving ? undefined : <Save className="h-4 w-4" />}
          >
            Save Clinic Availability
          </Button>
        </div>
      </form>
    </div>
  )
}
