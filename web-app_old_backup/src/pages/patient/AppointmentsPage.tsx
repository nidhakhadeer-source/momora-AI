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
import type {
  AppointmentBookingData,
  AppointmentSlotItem,
  UpcomingAppointmentItem,
} from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

function getLocalTodayIso(): string {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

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

function resolveAvailableSlotSelection(
  bookingData: AppointmentBookingData,
  preferredTime?: string,
): string {
  const available = bookingData.slots
    ? bookingData.slots.filter((s) => s.isAvailable).map((s) => s.time)
    : bookingData.availableTimeSlots
  if (preferredTime && available.includes(preferredTime)) {
    return preferredTime
  }
  return available[0] ?? ''
}

export function AppointmentsPage() {
  const { showToast } = useToast()

  const [data, setData] = useState<AppointmentBookingData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSlotsLoading, setIsSlotsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [todayIso] = useState(() => getLocalTodayIso())
  const [fallbackDates] = useState(() => getNextDates(5))
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | undefined>(undefined)
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedTime, setSelectedTime] = useState<string>('')
  const [isInPerson, setIsInPerson] = useState(true)
  const [isBooking, setIsBooking] = useState(false)
  const [bookingError, setBookingError] = useState<string | null>(null)

  const [rescheduleTarget, setRescheduleTarget] = useState<UpcomingAppointmentItem | null>(null)
  const [rescheduleDate, setRescheduleDate] = useState('')
  const [rescheduleTime, setRescheduleTime] = useState('')
  const [rescheduleSlots, setRescheduleSlots] = useState<AppointmentSlotItem[]>([])
  const [isRescheduleSlotsLoading, setIsRescheduleSlotsLoading] = useState(false)
  const [rescheduleError, setRescheduleError] = useState<string | null>(null)
  const [isRescheduling, setIsRescheduling] = useState(false)

  const [cancelTarget, setCancelTarget] = useState<UpcomingAppointmentItem | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)

  const fetchBookingState = useCallback(
    async (opts?: { doctorId?: number; date?: string; background?: boolean; slotOnly?: boolean }) => {
      const background = opts?.background ?? true
      const slotOnly = opts?.slotOnly ?? false
      if (slotOnly) setIsSlotsLoading(true)
      else if (background) setIsRefreshing(true)
      else setIsLoading(true)
      setErrorMessage(null)

      try {
        const response = await patientService.getAppointments({
          doctorId: opts?.doctorId,
          date: opts?.date,
        })
        if (response.success && response.data) {
          const nextData = response.data
          setData(nextData)
          setSelectedDoctorId(nextData.doctorId ?? opts?.doctorId)
          setSelectedDate(nextData.selectedDate || opts?.date || todayIso)
          setSelectedTime((prev) => resolveAvailableSlotSelection(nextData, prev))
        } else {
          throw new Error(response.message || 'Unable to load appointments.')
        }
      } catch (error) {
        setErrorMessage(getErrorMessage(error, 'Failed to fetch appointment schedule.'))
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
        setIsSlotsLoading(false)
      }
    },
    [todayIso],
  )

  useEffect(() => {
    let active = true
    patientService
      .getAppointments()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          const nextData = response.data
          setData(nextData)
          setSelectedDoctorId(nextData.doctorId)
          setSelectedDate(nextData.selectedDate || todayIso)
          setSelectedTime(resolveAvailableSlotSelection(nextData))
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
  }, [todayIso])

  const loadRescheduleSlots = useCallback(async (doctorId: number | undefined, dateIso: string) => {
    if (!dateIso) return
    setIsRescheduleSlotsLoading(true)
    setRescheduleError(null)
    try {
      const response = await patientService.getAppointments({ doctorId, date: dateIso })
      if (response.success && response.data) {
        const nextSlots: AppointmentSlotItem[] =
          response.data.slots ??
          response.data.availableTimeSlots.map((t) => ({
            time: t,
            endTime: t,
            label: t,
            rangeLabel: t,
            durationMinutes: 30,
            isBooked: false,
            isPast: false,
            isAvailable: true,
            status: 'available',
          }))
        setRescheduleSlots(nextSlots)
        const firstAvailable = nextSlots.find((s) => s.isAvailable)?.time ?? ''
        setRescheduleTime((prev) =>
          nextSlots.some((s) => s.isAvailable && s.time === prev) ? prev : firstAvailable,
        )
      }
    } catch (error) {
      setRescheduleError(getErrorMessage(error, 'Unable to load available slots for that date.'))
    } finally {
      setIsRescheduleSlotsLoading(false)
    }
  }, [])

  const handleDoctorChange = (nextDoctorId: number) => {
    setBookingError(null)
    setSelectedDoctorId(nextDoctorId)
    void fetchBookingState({ doctorId: nextDoctorId, slotOnly: true })
  }

  const handleDateChange = (nextDateIso: string) => {
    if (!nextDateIso) return
    setBookingError(null)
    setSelectedDate(nextDateIso)
    void fetchBookingState({ doctorId: selectedDoctorId, date: nextDateIso, slotOnly: true })
  }

  const handleBook = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedDate || !selectedTime) {
      setBookingError('No 30-minute slot is selected or available for this date.')
      return
    }
    setBookingError(null)
    setIsBooking(true)

    try {
      const response = await patientService.bookAppointment({
        doctorId: selectedDoctorId,
        doctorName: data?.doctorName || 'Dr Amelia Chen',
        dateText: selectedDate,
        timeText: selectedTime,
        isInPerson: isInPerson ? 1 : 0,
        status: 'Confirmed',
      })
      if (response.success) {
        const bookedMins = selectedSlotObj?.durationMinutes ?? slotDuration
        await fetchBookingState({ doctorId: selectedDoctorId, date: selectedDate, background: true })
        showToast({
          tone: 'success',
          title: 'Appointment booked',
          description: `Confirmed ${bookedMins}-minute visit for ${selectedDate} at ${selectedTime}.`,
        })
      } else {
        setBookingError(response.message || 'Could not book appointment.')
      }
    } catch (error) {
      setBookingError(getErrorMessage(error, 'Failed to book appointment.'))
      await fetchBookingState({ doctorId: selectedDoctorId, date: selectedDate, slotOnly: true })
    } finally {
      setIsBooking(false)
    }
  }

  const openReschedule = (appt: UpcomingAppointmentItem) => {
    const initialDate = appt.appointmentDate || selectedDate || todayIso
    setRescheduleTarget(appt)
    setRescheduleDate(initialDate)
    setRescheduleTime(appt.appointmentTime || '')
    setRescheduleError(null)
    void loadRescheduleSlots(appt.doctorId ?? selectedDoctorId, initialDate)
  }

  const handleReschedule = async (event: FormEvent) => {
    event.preventDefault()
    if (!rescheduleTarget) return
    if (!rescheduleDate || !rescheduleTime) {
      setRescheduleError('Select a date and an available 30-minute slot.')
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
        await fetchBookingState({ doctorId: selectedDoctorId, date: selectedDate, background: true })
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
      await loadRescheduleSlots(rescheduleTarget.doctorId ?? selectedDoctorId, rescheduleDate)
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
        await fetchBookingState({ doctorId: selectedDoctorId, date: selectedDate, background: true })
        showToast({
          tone: 'info',
          title: 'Appointment cancelled',
          description: 'The appointment slot has been released and your clinician was notified.',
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

  const dateChoices =
    data?.availableDates && data.availableDates.length > 0
      ? data.availableDates.map((d, idx) => ({
          iso: d.date || fallbackDates[idx]?.iso || todayIso,
          dayOfWeek: d.dayOfWeek,
          dayOfMonth: d.dayOfMonth,
          availableCount: d.availableCount,
        }))
      : fallbackDates.map((d) => ({ ...d, availableCount: undefined }))

  const slotDuration =
    (data?.slotDurationMinutes && data.slotDurationMinutes > 0 ? data.slotDurationMinutes : 0) ||
    data?.slots?.[0]?.durationMinutes ||
    30

  const allSlots: AppointmentSlotItem[] =
    data?.slots ??
    (data?.availableTimeSlots ?? []).map((t) => ({
      time: t,
      endTime: t,
      label: t,
      rangeLabel: t,
      durationMinutes: slotDuration,
      isBooked: false,
      isPast: false,
      isAvailable: true,
      status: 'available',
    }))

  const visibleScheduleSlots = allSlots.filter((s) => !s.isPast)
  const bookableSlots = visibleScheduleSlots.filter((s) => s.isAvailable)
  const hasAvailableSlots = bookableSlots.length > 0
  const selectedSlotObj = bookableSlots.find((s) => s.time === selectedTime) ?? null
  const doctors = data?.doctors ?? []
  const upcoming = data?.upcomingAppointments ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={data?.monthTitle || 'Appointments'}
        title="Appointments Calendar"
        subtitle="Schedule in-person or video antenatal checkups based on real-time doctor availability."
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
            onClick={() =>
              void fetchBookingState({ doctorId: selectedDoctorId, date: selectedDate, background: true })
            }
            disabled={isRefreshing}
          >
            Refresh
          </Button>
        }
      />

      {errorMessage && (
        <ErrorBanner
          message={errorMessage}
          onRetry={() =>
            void fetchBookingState({ doctorId: selectedDoctorId, date: selectedDate, background: true })
          }
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1.2fr]">
        {/* Booking Form */}
        <Card>
          <CardHeader
            title="Book New Visit"
            subtitle={`Pick a doctor, consultation date, and an available ${slotDuration}-minute slot`}
          />

          <form onSubmit={(e) => void handleBook(e)} className="space-y-5">
            <div className="space-y-3 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/60 p-3.5 dark:border-[#342a3d] dark:bg-[#241e2c]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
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
                <Badge tone="purple">{slotDuration} min slots</Badge>
              </div>

              {doctors.length > 1 && (
                <div>
                  <label
                    htmlFor="doctor-select"
                    className="mb-1 block text-[11px] font-semibold text-momora-subtitle dark:text-[#c7bccd]"
                  >
                    Select Doctor
                  </label>
                  <select
                    id="doctor-select"
                    value={selectedDoctorId ?? ''}
                    onChange={(e) => handleDoctorChange(Number(e.target.value))}
                    className="w-full rounded-xl border border-momora-border bg-white px-3 py-2 text-xs font-semibold text-momora-purple-text focus:outline-none dark:border-[#3d3245] dark:bg-[#1f1a24] dark:text-[#ede7ef]"
                  >
                    {doctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.name} · {doc.specialty}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-momora-subtitle dark:text-[#c7bccd]">
                Quick Date Selection
              </p>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {dateChoices.map((d) => {
                  const active = selectedDate === d.iso
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => handleDateChange(d.iso)}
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
                min={todayIso}
                onChange={(e) => handleDateChange(e.target.value)}
                required
              />
              <div>
                <p className="mb-1.5 block text-xs font-semibold tracking-wide text-momora-subtitle dark:text-[#c7bccd]">
                  Selected Slot ({slotDuration} min)
                </p>
                <div className="flex h-11 items-center rounded-xl border border-momora-border bg-momora-surface-subtle/60 px-3.5 text-sm font-semibold text-momora-purple-text dark:border-[#3d3245] dark:bg-[#1f1a24] dark:text-[#ede7ef]">
                  {selectedSlotObj ? selectedSlotObj.rangeLabel : 'No slot selected'}
                </div>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-momora-subtitle dark:text-[#c7bccd]">
                  Available {slotDuration}-Minute Slots
                </p>
                <span className="text-[11px] font-medium text-momora-muted dark:text-[#b4a7be]">
                  {bookableSlots.length} available
                </span>
              </div>

              {isSlotsLoading ? (
                <div className="rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/50 p-4 text-center text-xs text-momora-muted dark:border-[#342a3d] dark:bg-[#241e2c]">
                  Loading available slots...
                </div>
              ) : !hasAvailableSlots ? (
                <div className="rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/50 p-4 text-center dark:border-[#342a3d] dark:bg-[#241e2c]">
                  <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                    No Slots Available
                  </p>
                  <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                    All scheduled slots for this doctor on {selectedDate} are booked or unavailable. Please choose another date.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {visibleScheduleSlots.map((slot) => {
                    const isSelected = slot.isAvailable && selectedTime === slot.time
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.isAvailable}
                        onClick={() => {
                          if (slot.isAvailable) {
                            setSelectedTime(slot.time)
                            setBookingError(null)
                          }
                        }}
                        className={cn(
                          'flex flex-col items-center justify-center rounded-xl border px-3 py-2 text-xs font-semibold transition',
                          !slot.isAvailable
                            ? 'cursor-not-allowed border-momora-border-subtle/70 bg-momora-surface-subtle/60 text-momora-muted/60 line-through dark:border-[#2e2536] dark:bg-[#1a1620] dark:text-[#7c7087]'
                            : isSelected
                              ? 'border-momora-purple bg-momora-lavender-bg text-momora-purple-dark dark:border-[#d4b3dc] dark:bg-[#3b2745] dark:text-[#f1e7f5]'
                              : 'border-momora-border-subtle bg-white text-momora-purple-text hover:border-momora-purple/40 dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#ede7ef]',
                        )}
                      >
                        <span>{slot.label}</span>
                        <span className="mt-0.5 text-[10px] font-medium opacity-75">
                          {slot.isBooked ? 'Booked' : `${slot.time}–${slot.endTime}`}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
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
              disabled={!hasAvailableSlots || !selectedTime || isSlotsLoading}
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
          <Input
            label="New Date"
            type="date"
            min={todayIso}
            value={rescheduleDate}
            onChange={(e) => {
              const nextDate = e.target.value
              setRescheduleDate(nextDate)
              void loadRescheduleSlots(
                rescheduleTarget?.doctorId ?? selectedDoctorId,
                nextDate,
              )
            }}
            required
          />

          <div>
            <p className="mb-2 text-xs font-semibold text-momora-subtitle dark:text-[#c7bccd]">
              Available Slots
            </p>
            {isRescheduleSlotsLoading ? (
              <p className="text-xs text-momora-muted">Loading available slots...</p>
            ) : rescheduleSlots.filter((s) => s.isAvailable).length === 0 ? (
              <div className="rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/60 p-3 text-center text-xs font-semibold text-momora-purple-text dark:border-[#342a3d] dark:bg-[#241e2c] dark:text-[#ede7ef]">
                No Slots Available
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {rescheduleSlots
                  .filter((s) => !s.isPast)
                  .map((slot) => {
                    const active = slot.isAvailable && rescheduleTime === slot.time
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.isAvailable}
                        onClick={() => {
                          if (slot.isAvailable) {
                            setRescheduleTime(slot.time)
                            setRescheduleError(null)
                          }
                        }}
                        className={cn(
                          'rounded-xl border px-2.5 py-2 text-xs font-semibold transition',
                          !slot.isAvailable
                            ? 'cursor-not-allowed border-momora-border-subtle/70 bg-momora-surface-subtle/60 text-momora-muted/60 line-through dark:border-[#2e2536] dark:bg-[#1a1620]'
                            : active
                              ? 'border-momora-purple bg-momora-lavender-bg text-momora-purple-dark dark:border-[#d4b3dc] dark:bg-[#3b2745] dark:text-[#f1e7f5]'
                              : 'border-momora-border-subtle bg-white text-momora-purple-text hover:border-momora-purple/40 dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#ede7ef]',
                        )}
                      >
                        {slot.label}
                        {slot.isBooked ? ' (Booked)' : ''}
                      </button>
                    )
                  })}
              </div>
            )}
          </div>

          {rescheduleError && <ErrorBanner message={rescheduleError} />}
          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRescheduleTarget(null)}>
              Keep Original
            </Button>
            <Button
              type="submit"
              disabled={!rescheduleTime || isRescheduleSlotsLoading}
              isLoading={isRescheduling}
            >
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
            ? `Your ${cancelTarget.formattedDate} visit at ${cancelTarget.appointmentTime} will be cancelled and its slot will be released.`
            : ''
        }
        confirmLabel="Cancel Appointment"
        isLoading={isCancelling}
      />
    </div>
  )
}
