import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  Stethoscope,
  Video,
  XCircle,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DashboardSkeleton,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  PageHeader,
  StatCard,
} from '@/components'
import { useToast } from '@/hooks'
import { doctorService } from '@/services'
import type { DoctorAppointmentItem, DoctorScheduleData } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

export function DoctorSchedulePage() {
  const { showToast } = useToast()

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [schedule, setSchedule] = useState<DoctorScheduleData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  const [rescheduleTarget, setRescheduleTarget] = useState<DoctorAppointmentItem | null>(null)
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState('')
  const [rescheduleError, setRescheduleError] = useState<string | null>(null)
  const [isRescheduling, setIsRescheduling] = useState(false)

  const [cancelTarget, setCancelTarget] = useState<DoctorAppointmentItem | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)

  const reloadSchedule = useCallback(async (dateIso: string, background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await doctorService.getSchedule(dateIso)
      if (response.success && response.data) {
        setSchedule(response.data)
      } else {
        throw new Error(response.message || 'Unable to load schedule.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to load doctor appointment schedule.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    doctorService
      .getSchedule(selectedDate)
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setSchedule(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load schedule.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to load doctor appointment schedule.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [selectedDate])

  const handleConfirmVisit = async (appt: DoctorAppointmentItem) => {
    setConfirmingId(appt.id)
    try {
      const res = await doctorService.confirmAppointment(Number(appt.id))
      if (res.success) {
        await reloadSchedule(selectedDate, true)
        showToast({
          tone: 'success',
          title: 'Visit confirmed',
          description: `${appt.patientName}'s visit is marked Confirmed.`,
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Confirm failed',
          description: res.message || 'Could not confirm visit.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Confirm failed',
        description: getErrorMessage(error, 'Unable to confirm appointment.'),
      })
    } finally {
      setConfirmingId(null)
    }
  }

  const openReschedule = (appt: DoctorAppointmentItem) => {
    setRescheduleTarget(appt)
    setNewDate(appt.appointmentDate || selectedDate)
    setNewTime(appt.appointmentTime || '10:30')
    setRescheduleError(null)
  }

  const handleReschedule = async (event: FormEvent) => {
    event.preventDefault()
    if (!rescheduleTarget) return
    if (!newDate || !newTime) {
      setRescheduleError('Select a new date and time.')
      return
    }
    setRescheduleError(null)
    setIsRescheduling(true)

    try {
      const res = await doctorService.rescheduleAppointment(
        Number(rescheduleTarget.id),
        newDate,
        newTime,
      )
      if (res.success) {
        setRescheduleTarget(null)
        await reloadSchedule(selectedDate, true)
        showToast({
          tone: 'success',
          title: 'Visit rescheduled',
          description: `Moved ${rescheduleTarget.patientName} to ${newDate} at ${newTime}.`,
        })
      } else {
        setRescheduleError(res.message || 'Could not reschedule visit.')
      }
    } catch (error) {
      setRescheduleError(getErrorMessage(error, 'Unable to reschedule visit.'))
    } finally {
      setIsRescheduling(false)
    }
  }

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return
    setIsCancelling(true)
    try {
      const res = await doctorService.cancelAppointment(Number(cancelTarget.id))
      if (res.success) {
        setCancelTarget(null)
        await reloadSchedule(selectedDate, true)
        showToast({
          tone: 'info',
          title: 'Visit cancelled',
          description: `Cancelled ${cancelTarget.patientName}'s appointment.`,
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Cancel failed',
          description: res.message || 'Unable to cancel visit.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Cancel failed',
        description: getErrorMessage(error, 'Unable to cancel visit.'),
      })
    } finally {
      setIsCancelling(false)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const appointments = schedule?.appointments ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={sanitizeDisplayText(schedule?.dateText, 'Clinic Schedule')}
        title="Appointment Schedule"
        subtitle="Manage daily patient visits with confirm, reschedule, and cancel actions."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="date"
              aria-label="Filter schedule by date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-momora-border bg-white px-3 py-1.5 text-xs font-semibold text-momora-purple-text focus:outline-none dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#ede7ef]"
            />
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
              onClick={() => void reloadSchedule(selectedDate, true)}
              disabled={isRefreshing}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void reloadSchedule(selectedDate, true)} />
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Visits"
          value={schedule?.totalVisitsCount ?? 0}
          meta={sanitizeDisplayText(schedule?.visitsSummaryNote, 'Selected clinic date')}
          tone="purple"
          icon={<CalendarClock className="h-5 w-5" />}
        />
        <StatCard
          label="Upcoming Visits"
          value={schedule?.upcomingVisitsCount ?? 0}
          meta="Scheduled or confirmed"
          tone="rose"
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          label="Completed"
          value={schedule?.completedVisitsCount ?? 0}
          meta="Finished consultations"
          tone="mint"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
      </div>

      <Card>
        <CardHeader
          title={`Visits for ${sanitizeDisplayText(schedule?.dateText, selectedDate)}`}
          subtitle="Confirm incoming bookings, update appointment times, or review patient history"
        />

        {appointments.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" />}
            title="No visits scheduled for this date"
            description="Select another clinic date above or update your weekly clinic availability."
            action={
              <Link to="/doctor/availability">
                <Button size="sm" variant="secondary">
                  Configure Weekly Availability
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {appointments.map((appt) => {
              const statusLower = appt.statusText.toLowerCase()
              const isScheduled = statusLower === 'scheduled'
              const isCompleted = statusLower === 'completed'

              return (
                <div
                  key={appt.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-momora-border-subtle bg-white p-4 sm:flex-row sm:items-center dark:border-[#342a3d] dark:bg-[#221c29]"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="purple">{appt.timeText || appt.appointmentTime}</Badge>
                      <h3 className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                        {appt.patientName}
                      </h3>
                      <Badge
                        tone={isCompleted ? 'mint' : statusLower === 'confirmed' ? 'blue' : 'amber'}
                      >
                        {appt.statusText}
                      </Badge>
                    </div>

                    <p className="flex flex-wrap items-center gap-2 text-xs text-momora-subtitle dark:text-[#c7bccd]">
                      <span className="inline-flex items-center gap-1">
                        {appt.isVideo ? (
                          <Video className="h-3.5 w-3.5 text-[#2563eb]" />
                        ) : (
                          <Stethoscope className="h-3.5 w-3.5 text-momora-purple" />
                        )}
                        {sanitizeDisplayText(appt.visitTypeAndMode)}
                      </span>
                      {appt.locationNotes && (
                        <span className="text-momora-muted dark:text-[#9c8ea7]">
                          · {sanitizeDisplayText(appt.locationNotes)}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <Link to={`/doctor/patients/${encodeURIComponent(appt.patientId)}`}>
                      <Button
                        size="sm"
                        variant="secondary"
                        rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                      >
                        History
                      </Button>
                    </Link>

                    {isScheduled && (
                      <Button
                        size="sm"
                        isLoading={confirmingId === appt.id}
                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => void handleConfirmVisit(appt)}
                      >
                        Confirm
                      </Button>
                    )}

                    {!isCompleted && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => openReschedule(appt)}>
                          Reschedule
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Cancel visit with ${appt.patientName}`}
                          onClick={() => setCancelTarget(appt)}
                        >
                          <XCircle className="h-3.5 w-3.5 text-[#b71c1c] dark:text-[#f87171]" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Patient Appointment"
        subtitle={rescheduleTarget ? `Patient: ${rescheduleTarget.patientName}` : undefined}
      >
        <form onSubmit={(e) => void handleReschedule(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New Date"
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              required
            />
            <Input
              label="New Time"
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              required
            />
          </div>
          {rescheduleError && <ErrorBanner message={rescheduleError} />}
          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isRescheduling}>
              Save New Slot
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => void handleConfirmCancel()}
        title="Cancel patient appointment?"
        description={
          cancelTarget
            ? `This will cancel ${cancelTarget.patientName}'s appointment at ${cancelTarget.timeText}.`
            : ''
        }
        confirmLabel="Cancel Visit"
        isLoading={isCancelling}
      />
    </div>
  )
}
