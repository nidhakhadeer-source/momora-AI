import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Calendar,
  CalendarPlus,
  Clock,
  MapPin,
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
} from '@/components'
import { useToast } from '@/hooks'
import { patientService } from '@/services'
import type { AppointmentBookingData, UpcomingAppointmentItem } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

function getNextDates(count = 5): { iso: string; dayOfWeek: string; dayOfMonth: number }[] {
  const result: { iso: string; dayOfWeek: string; dayOfMonth: number }[] = []
  const now = new Date()
  for (let i = 0; i < count; i++) {
    const d = new Date(now)
    d.setDate(now.getDate() + i)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    result.push({
      iso: `${yyyy}-${mm}-${dd}`,
      dayOfWeek: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayOfMonth: d.getDate(),
    })
  }
  return result
}

export function AppointmentsPage() {
  const { showToast } = useToast()

  const [data, setData] = useState<AppointmentBookingData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [dateChoices] = useState(() => getNextDates(5))
  const [selectedDate, setSelectedDate] = useState(() => getNextDates(5)[2]?.iso || new Date().toISOString().slice(0, 10))
  const [selectedTime, setSelectedTime] = useState('10:30')
  const [isInPerson, setIsInPerson] = useState(true)
  const [isBooking, setIsBooking] = useState(false)
  const [bookingError, setBookingError] = useState<string | null>(null)

  const [rescheduleTarget, setRescheduleTarget] = useState<UpcomingAppointmentItem | null>(null)
  const [rescheduleDate, setRescheduleDate] = useState('')
  const [rescheduleTime, setRescheduleTime] = useState('')
  const [rescheduleError, setRescheduleError] = useState<string | null>(null)
  const [isRescheduling, setIsRescheduling] = useState(false)

  const [cancelTarget, setCancelTarget] = useState<UpcomingAppointmentItem | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)

  const refreshAppointments = useCallback(async (background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await patientService.getAppointments()
      if (response.success && response.data) {
        setData(response.data)
      } else {
        throw new Error(response.message || 'Unable to load appointments.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch appointment schedule.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    patientService
      .getAppointments()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setData(response.data)
          if (response.data.availableTimeSlots.length > 0) {
            setSelectedTime(response.data.availableTimeSlots[1] || response.data.availableTimeSlots[0])
          }
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load appointments.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch appointment schedule.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleBook = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedDate || !selectedTime) {
      setBookingError('Choose both a consultation date and time slot.')
      return
    }
    setBookingError(null)
    setIsBooking(true)

    try {
      const response = await patientService.bookAppointment({
        doctorName: data?.doctorName || 'Dr Amelia Chen',
        dateText: selectedDate,
        timeText: selectedTime,
        isInPerson: isInPerson ? 1 : 0,
        status: 'Confirmed',
      })
      if (response.success) {
        await refreshAppointments(true)
        showToast({
          tone: 'success',
          title: 'Appointment booked',
          description: `Confirmed for ${selectedDate} at ${selectedTime}.`,
        })
      } else {
        setBookingError(response.message || 'Could not book appointment.')
      }
    } catch (error) {
      setBookingError(getErrorMessage(error, 'Failed to book appointment.'))
    } finally {
      setIsBooking(false)
    }
  }

  const openReschedule = (appt: UpcomingAppointmentItem) => {
    setRescheduleTarget(appt)
    setRescheduleDate(appt.appointmentDate || selectedDate)
    setRescheduleTime(appt.appointmentTime || '10:30')
    setRescheduleError(null)
  }

  const handleReschedule = async (event: FormEvent) => {
    event.preventDefault()
    if (!rescheduleTarget) return
    if (!rescheduleDate || !rescheduleTime) {
      setRescheduleError('Select a new date and time.')
      return
    }
    setRescheduleError(null)
    setIsRescheduling(true)

    try {
      const response = await patientService.rescheduleAppointment(
        rescheduleTarget.id,
        rescheduleDate,
        rescheduleTime,
      )
      if (response.success) {
        setRescheduleTarget(null)
        await refreshAppointments(true)
        showToast({
          tone: 'success',
          title: 'Appointment rescheduled',
          description: `Moved to ${rescheduleDate} at ${rescheduleTime}.`,
        })
      } else {
        setRescheduleError(response.message || 'Could not reschedule appointment.')
      }
    } catch (error) {
      setRescheduleError(getErrorMessage(error, 'Failed to reschedule appointment.'))
    } finally {
      setIsRescheduling(false)
    }
  }

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return
    setIsCancelling(true)
    try {
      const response = await patientService.cancelAppointment(cancelTarget.id)
      if (response.success) {
        setCancelTarget(null)
        await refreshAppointments(true)
        showToast({
          tone: 'info',
          title: 'Appointment cancelled',
          description: 'Your clinician has been notified of the cancellation.',
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Cancel failed',
          description: response.message || 'Unable to cancel appointment.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Cancel failed',
        description: getErrorMessage(error, 'Unable to cancel appointment.'),
      })
    } finally {
      setIsCancelling(false)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const timeSlots = data?.availableTimeSlots.length
    ? data.availableTimeSlots
    : ['09:00', '10:30', '14:00']
  const upcoming = data?.upcomingAppointments ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={data?.monthTitle || 'Appointments'}
        title="Appointments Calendar"
        subtitle="Schedule in-person or video antenatal checkups with your assigned care clinician."
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
            onClick={() => void refreshAppointments(true)}
            disabled={isRefreshing}
          >
            Refresh
          </Button>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshAppointments(true)} />
      )}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1.2fr]">
        {/* Booking Form */}
        <Card>
          <CardHeader
            title="Book New Visit"
            subtitle="Pick a date, preferred slot, and visit mode"
          />

          <form onSubmit={(e) => void handleBook(e)} className="space-y-5">
            <div className="flex items-center gap-3 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/60 p-3.5 dark:border-[#342a3d] dark:bg-[#241e2c]">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                  {data?.doctorName || 'Assigned Doctor'}
                </p>
                <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                  {sanitizeDisplayText(data?.doctorSpecialty, 'Obstetrics & Maternity Care')}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-momora-subtitle dark:text-[#c7bccd]">
                Quick Date Selection
              </p>
              <div className="grid grid-cols-5 gap-2">
                {dateChoices.map((d) => {
                  const active = selectedDate === d.iso
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setSelectedDate(d.iso)}
                      className={cn(
                        'flex flex-col items-center rounded-xl border py-2.5 text-xs transition',
                        active
                          ? 'border-momora-purple bg-momora-purple text-white dark:border-[#d4b3dc] dark:bg-[#d4b3dc] dark:text-[#1f1a24]'
                          : 'border-momora-border-subtle bg-white text-momora-purple-text hover:border-momora-purple/40 dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#ede7ef]',
                      )}
                    >
                      <span className="text-[10px] font-medium opacity-80">{d.dayOfWeek}</span>
                      <span className="mt-0.5 text-sm font-bold">{d.dayOfMonth}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Or Choose Specific Date"
                type="date"
                value={selectedDate}
                min={dateChoices[0]?.iso}
                onChange={(e) => setSelectedDate(e.target.value)}
                required
              />
              <Input
                label="Preferred Time"
                type="time"
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                required
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-momora-subtitle dark:text-[#c7bccd]">
                Suggested Clinic Slots
              </p>
              <div className="flex flex-wrap gap-2">
                {timeSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedTime(slot)}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                      selectedTime === slot
                        ? 'border-momora-purple bg-momora-lavender-bg text-momora-purple-dark dark:border-[#d4b3dc] dark:bg-[#3b2745] dark:text-[#f1e7f5]'
                        : 'border-momora-border-subtle bg-white text-momora-muted dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#b4a7be]',
                    )}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-momora-subtitle dark:text-[#c7bccd]">
                Visit Mode
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsInPerson(true)}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition',
                    isInPerson
                      ? 'border-momora-purple bg-momora-lavender-bg text-momora-purple-dark dark:border-[#d4b3dc] dark:bg-[#3b2745] dark:text-[#f1e7f5]'
                      : 'border-momora-border-subtle bg-white text-momora-muted dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#b4a7be]',
                  )}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  In-person Clinic
                </button>
                <button
                  type="button"
                  onClick={() => setIsInPerson(false)}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition',
                    !isInPerson
                      ? 'border-momora-purple bg-momora-lavender-bg text-momora-purple-dark dark:border-[#d4b3dc] dark:bg-[#3b2745] dark:text-[#f1e7f5]'
                      : 'border-momora-border-subtle bg-white text-momora-muted dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#b4a7be]',
                  )}
                >
                  <Video className="h-3.5 w-3.5" />
                  Video Consultation
                </button>
              </div>
            </div>

            {bookingError && <ErrorBanner message={bookingError} />}

            <Button
              type="submit"
              fullWidth
              isLoading={isBooking}
              leftIcon={isBooking ? undefined : <CalendarPlus className="h-4 w-4" />}
            >
              Confirm Appointment
            </Button>
          </form>
        </Card>

        {/* Upcoming Appointments List */}
        <Card>
          <CardHeader
            title="Upcoming Appointments"
            subtitle="Manage, reschedule, or cancel scheduled consultations"
            action={<Badge tone="purple">{upcoming.length} upcoming</Badge>}
          />

          {upcoming.length === 0 ? (
            <EmptyState
              icon={<Calendar className="h-5 w-5" />}
              title="No upcoming appointments"
              description="Use the booking panel on the left to schedule your next antenatal visit."
            />
          ) : (
            <div className="space-y-3">
              {upcoming.map((appt) => (
                <div
                  key={appt.id}
                  className="space-y-3 rounded-2xl border border-momora-border-subtle bg-white p-4 dark:border-[#342a3d] dark:bg-[#221c29]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                          {appt.appointmentType || 'Antenatal Consultation'}
                        </h3>
                        <Badge tone={appt.status === 'Confirmed' ? 'mint' : 'amber'}>
                          {appt.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs font-medium text-momora-subtitle dark:text-[#c7bccd]">
                        {appt.doctorName}
                      </p>
                    </div>

                    <Badge tone={appt.isInPerson ? 'neutral' : 'blue'}>
                      {appt.isInPerson ? 'In-person' : 'Video'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-momora-muted dark:text-[#b4a7be]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-momora-purple" />
                      {appt.formattedDate}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-momora-rose" />
                      {appt.appointmentTime}
                    </span>
                  </div>

                  {appt.locationNotes && (
                    <p className="text-xs text-momora-muted dark:text-[#a69cad]">
                      {sanitizeDisplayText(appt.locationNotes)}
                    </p>
                  )}

                  <div className="flex flex-wrap justify-end gap-2 border-t border-momora-border-subtle pt-3 dark:border-[#2e2536]">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openReschedule(appt)}
                    >
                      Reschedule
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<XCircle className="h-3.5 w-3.5 text-[#b71c1c] dark:text-[#f87171]" />}
                      onClick={() => setCancelTarget(appt)}
                    >
                      Cancel Visit
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Appointment"
        subtitle={
          rescheduleTarget
            ? `${rescheduleTarget.appointmentType} with ${rescheduleTarget.doctorName}`
            : undefined
        }
      >
        <form onSubmit={(e) => void handleReschedule(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New Date"
              type="date"
              min={dateChoices[0]?.iso}
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              required
            />
            <Input
              label="New Time"
              type="time"
              value={rescheduleTime}
              onChange={(e) => setRescheduleTime(e.target.value)}
              required
            />
          </div>
          {rescheduleError && <ErrorBanner message={rescheduleError} />}
          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRescheduleTarget(null)}>
              Keep Original
            </Button>
            <Button type="submit" isLoading={isRescheduling}>
              Confirm New Time
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => void handleConfirmCancel()}
        title="Cancel this appointment?"
        description={
          cancelTarget
            ? `Your ${cancelTarget.formattedDate} visit at ${cancelTarget.appointmentTime} will be cancelled.`
            : ''
        }
        confirmLabel="Cancel Appointment"
        isLoading={isCancelling}
      />
    </div>
  )
}
