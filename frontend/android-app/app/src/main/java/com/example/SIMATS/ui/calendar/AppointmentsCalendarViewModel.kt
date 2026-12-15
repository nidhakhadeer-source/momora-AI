package com.example.SIMATS.ui.calendar

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.SIMATS.data.model.AppointmentBookingData
import com.example.SIMATS.data.model.AppointmentSlotItem
import com.example.SIMATS.data.model.CalendarDateItem
import com.example.SIMATS.data.model.UpcomingAppointmentItem
import com.example.SIMATS.data.repository.AppointmentRepository
import com.example.SIMATS.data.repository.AppointmentRepositoryImpl
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone

class AppointmentsCalendarViewModel(
    private val repository: AppointmentRepository = AppointmentRepositoryImpl()
) : ViewModel() {

    private val _uiState = MutableStateFlow(AppointmentsCalendarUiState())
    val uiState: StateFlow<AppointmentsCalendarUiState> = _uiState.asStateFlow()

    init {
        loadData(doctorId = null, dateIso = null, slotOnly = false)
    }

    private fun getClinicCalendar(): Calendar {
        return Calendar.getInstance(TimeZone.getDefault())
    }

    private fun todayIso(): String {
        return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(getClinicCalendar().time)
    }

    fun onEvent(event: AppointmentsCalendarUiEvent) {
        when (event) {
            is AppointmentsCalendarUiEvent.OnVisitTypeToggled -> {
                _uiState.value = _uiState.value.copy(isInPerson = event.isInPerson)
            }
            is AppointmentsCalendarUiEvent.OnDoctorSelected -> {
                val state = _uiState.value
                _uiState.value = state.copy(selectedDoctorId = event.doctorId, errorMessage = null)
                loadData(doctorId = event.doctorId, dateIso = null, slotOnly = true)
            }
            is AppointmentsCalendarUiEvent.OnDateSelected -> {
                val state = _uiState.value
                val matched = state.bookingData?.availableDates?.find { it.dayOfMonth == event.dayOfMonth }
                val nextDateIso = matched?.date ?: resolveDateIsoFromDayMonth(
                    dayOfMonth = event.dayOfMonth,
                    monthTitle = state.selectedMonthTitle ?: state.bookingData?.monthTitle
                )
                loadData(doctorId = state.selectedDoctorId, dateIso = nextDateIso, slotOnly = true)
            }
            is AppointmentsCalendarUiEvent.OnDateIsoSelected -> {
                val state = _uiState.value
                loadData(doctorId = state.selectedDoctorId, dateIso = event.dateIso, slotOnly = true)
            }
            is AppointmentsCalendarUiEvent.OnTimeSlotSelected -> {
                val valid = _uiState.value.availableTimeSlotsForSelectedDate
                if (valid.contains(event.timeSlot)) {
                    _uiState.value = _uiState.value.copy(selectedTimeSlot = event.timeSlot, errorMessage = null)
                }
            }
            is AppointmentsCalendarUiEvent.OnNavTabSelected -> {
                _uiState.value = _uiState.value.copy(selectedNavIndex = event.index)
            }
            AppointmentsCalendarUiEvent.OnConfirmAppointmentClicked -> {
                confirmBooking()
            }
            is AppointmentsCalendarUiEvent.OnOpenRescheduleDialog -> {
                openRescheduleDialog(event.appointment)
            }
            is AppointmentsCalendarUiEvent.OnRescheduleDateSelected -> {
                loadRescheduleSlots(event.dateIso)
            }
            is AppointmentsCalendarUiEvent.OnRescheduleSlotSelected -> {
                _uiState.value = _uiState.value.copy(rescheduleTimeSlot = event.timeSlot, errorMessage = null)
            }
            AppointmentsCalendarUiEvent.OnDismissRescheduleDialog -> {
                _uiState.value = _uiState.value.copy(
                    rescheduleTarget = null,
                    rescheduleSlots = emptyList(),
                    rescheduleTimeSlot = "",
                    isRescheduleSlotsLoading = false
                )
            }
            AppointmentsCalendarUiEvent.OnConfirmRescheduleDialog -> {
                val state = _uiState.value
                val target = state.rescheduleTarget ?: return
                if (state.rescheduleDateIso.isBlank() || state.rescheduleTimeSlot.isBlank()) {
                    _uiState.value = state.copy(errorMessage = "Please select an available slot")
                    return
                }
                rescheduleUpcomingAppointment(target.id, state.rescheduleDateIso, state.rescheduleTimeSlot)
            }
            is AppointmentsCalendarUiEvent.OnRescheduleUpcomingAppointment -> {
                rescheduleUpcomingAppointment(event.appointmentId, event.newDate, event.newTime)
            }
            is AppointmentsCalendarUiEvent.OnCancelUpcomingAppointment -> {
                cancelUpcomingAppointment(event.appointmentId)
            }
            AppointmentsCalendarUiEvent.OnClearActionMessage -> {
                _uiState.value = _uiState.value.copy(actionMessage = null)
            }
            AppointmentsCalendarUiEvent.OnDismissConfirmationDialog -> {
                _uiState.value = _uiState.value.copy(isConfirmedSuccess = false, confirmationMessage = null)
            }
            AppointmentsCalendarUiEvent.OnNextMonthClicked -> {
                val newOffset = if (_uiState.value.monthOffset == 0) 1 else 0
                val cal = getClinicCalendar()
                if (newOffset == 1) {
                    cal.add(Calendar.MONTH, 1)
                    cal.set(Calendar.DAY_OF_MONTH, 1)
                }
                val targetDateIso = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(cal.time)
                _uiState.value = _uiState.value.copy(monthOffset = newOffset)
                loadData(doctorId = _uiState.value.selectedDoctorId, dateIso = targetDateIso, slotOnly = true)
            }
            AppointmentsCalendarUiEvent.OnBackClicked -> {}
            AppointmentsCalendarUiEvent.OnNotificationClicked -> {}
            AppointmentsCalendarUiEvent.OnRetryClicked -> {
                val state = _uiState.value
                loadData(doctorId = state.selectedDoctorId, dateIso = state.selectedDateIso, slotOnly = false)
            }
        }
    }

    private fun resolveDateIsoFromDayMonth(dayOfMonth: Int, monthTitle: String?): String {
        val cal = getClinicCalendar()
        if (!monthTitle.isNullOrBlank()) {
            try {
                SimpleDateFormat("MMMM yyyy", Locale.US).parse(monthTitle)?.let { parsed ->
                    cal.time = parsed
                }
            } catch (_: Exception) {}
        }
        cal.set(Calendar.DAY_OF_MONTH, dayOfMonth)
        return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(cal.time)
    }

    private fun parseDateDetails(dateIso: String): Triple<Int, String, String> {
        val cal = getClinicCalendar()
        try {
            SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(dateIso)?.let { cal.time = it }
        } catch (_: Exception) {}
        val dom = cal.get(Calendar.DAY_OF_MONTH)
        val dow = SimpleDateFormat("EEE", Locale.US).format(cal.time)
        val monthTitle = SimpleDateFormat("MMMM yyyy", Locale.US).format(cal.time)
        return Triple(dom, dow, monthTitle)
    }

    private fun loadData(
        doctorId: Int?,
        dateIso: String?,
        slotOnly: Boolean,
        preserveErrorMessage: Boolean = false
    ) {
        _uiState.value = _uiState.value.copy(
            isLoading = if (!slotOnly) true else _uiState.value.isLoading,
            isSlotsLoading = slotOnly,
            errorMessage = if (preserveErrorMessage) _uiState.value.errorMessage else null
        )
        viewModelScope.launch {
            repository.getBookingData(doctorId = doctorId, date = dateIso).collect { result ->
                result.fold(
                    onSuccess = { data ->
                        val resolvedDate = data.selectedDate ?: dateIso ?: todayIso()
                        val (dom, dow, monthTitle) = parseDateDetails(resolvedDate)
                        val slotDuration = data.slotDurationMinutes.takeIf { it > 0 } ?: 30

                        val resolvedSlots = if (data.slots.isNotEmpty()) {
                            data.slots
                        } else {
                            data.availableTimeSlots.map { t ->
                                AppointmentSlotItem(
                                    time = t,
                                    endTime = t,
                                    label = t,
                                    rangeLabel = t,
                                    durationMinutes = slotDuration,
                                    isBooked = false,
                                    isPast = false,
                                    isAvailable = true,
                                    status = "available"
                                )
                            }
                        }

                        val availableTimes = resolvedSlots.filter { it.isAvailable }.map { it.time }
                        val prevSlot = _uiState.value.selectedTimeSlot
                        val nextSlot = if (prevSlot != null && availableTimes.contains(prevSlot)) {
                            prevSlot
                        } else {
                            availableTimes.firstOrNull()
                        }

                        // Ensure 5-day date strip covers the selected date cleanly when jumping ahead
                        val dateItems = buildWindowDates(resolvedDate, data.availableDates)

                        _uiState.value = _uiState.value.copy(
                            bookingData = data.copy(
                                monthTitle = monthTitle,
                                availableDates = dateItems,
                                availableTimeSlots = availableTimes
                            ),
                            selectedDoctorId = data.doctorId ?: doctorId,
                            selectedDateIso = resolvedDate,
                            selectedDayOfMonth = dom,
                            selectedDayOfWeek = dow,
                            selectedMonthTitle = monthTitle,
                            selectedTimeSlot = nextSlot,
                            availableTimeSlotsForSelectedDate = availableTimes,
                            slotsForSelectedDate = resolvedSlots,
                            isLoading = false,
                            isSlotsLoading = false,
                            errorMessage = if (preserveErrorMessage) _uiState.value.errorMessage else null
                        )
                    },
                    onFailure = { err ->
                        val fallbackDate = dateIso ?: todayIso()
                        val (dom, dow, monthTitle) = parseDateDetails(fallbackDate)
                        val existing = _uiState.value.bookingData
                        _uiState.value = _uiState.value.copy(
                            bookingData = existing ?: AppointmentBookingData(
                                doctorName = "Dr Amelia Chen",
                                doctorSpecialty = "Obstetrician · Willow Maternity Clinic",
                                monthTitle = monthTitle,
                                availableDates = buildWindowDates(fallbackDate, emptyList()),
                                availableTimeSlots = emptyList(),
                                defaultType = "Routine antenatal check",
                                defaultLocationNotes = "Willow Maternity Clinic · Room 3"
                            ),
                            selectedDateIso = fallbackDate,
                            selectedDayOfMonth = dom,
                            selectedDayOfWeek = dow,
                            selectedMonthTitle = monthTitle,
                            selectedTimeSlot = null,
                            availableTimeSlotsForSelectedDate = emptyList(),
                            slotsForSelectedDate = emptyList(),
                            isLoading = false,
                            isSlotsLoading = false,
                            errorMessage = err.message ?: "Failed to load appointments"
                        )
                    }
                )
            }
        }
    }

    private fun buildWindowDates(
        selectedIso: String,
        backendDates: List<CalendarDateItem>
    ): List<CalendarDateItem> {
        val backendInRange = backendDates.any { it.date == selectedIso }
        if (backendDates.isNotEmpty() && backendInRange) {
            return backendDates.map { item ->
                item.copy(isSelected = item.date == selectedIso)
            }
        }
        val cal = getClinicCalendar()
        try {
            SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(selectedIso)?.let { cal.time = it }
        } catch (_: Exception) {}
        return (0 until 5).map { offset ->
            val c = (cal.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, offset) }
            val iso = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(c.time)
            val dow = SimpleDateFormat("EEE", Locale.US).format(c.time)
            val dom = c.get(Calendar.DAY_OF_MONTH)
            CalendarDateItem(
                date = iso,
                dayOfWeek = dow,
                dayOfMonth = dom,
                isSelected = iso == selectedIso
            )
        }
    }

    private fun openRescheduleDialog(appointment: UpcomingAppointmentItem) {
        val initDate = appointment.appointmentDate.ifBlank { todayIso() }
        _uiState.value = _uiState.value.copy(
            rescheduleTarget = appointment,
            rescheduleDateIso = initDate,
            rescheduleTimeSlot = "",
            rescheduleSlots = emptyList(),
            isRescheduleSlotsLoading = true,
            errorMessage = null
        )
        loadRescheduleSlots(initDate)
    }

    private fun loadRescheduleSlots(dateIso: String) {
        val state = _uiState.value
        val target = state.rescheduleTarget ?: return
        val doctorId = target.doctorId ?: state.selectedDoctorId
        _uiState.value = state.copy(
            rescheduleDateIso = dateIso,
            isRescheduleSlotsLoading = true,
            errorMessage = null
        )
        viewModelScope.launch {
            repository.getBookingData(doctorId = doctorId, date = dateIso).collect { result ->
                result.fold(
                    onSuccess = { data ->
                        val slotDuration = data.slotDurationMinutes.takeIf { it > 0 } ?: 30
                        val nextSlots = data.slots.ifEmpty {
                            data.availableTimeSlots.map { t ->
                                AppointmentSlotItem(
                                    time = t,
                                    endTime = t,
                                    label = t,
                                    rangeLabel = t,
                                    durationMinutes = slotDuration,
                                    isBooked = false,
                                    isPast = false,
                                    isAvailable = true,
                                    status = "available"
                                )
                            }
                        }
                        val firstAvail = nextSlots.firstOrNull { it.isAvailable }?.time ?: ""
                        val currentResched = _uiState.value.rescheduleTimeSlot
                        val chosen = if (nextSlots.any { it.isAvailable && it.time == currentResched }) {
                            currentResched
                        } else {
                            firstAvail
                        }
                        _uiState.value = _uiState.value.copy(
                            rescheduleSlots = nextSlots,
                            rescheduleTimeSlot = chosen,
                            isRescheduleSlotsLoading = false
                        )
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            rescheduleSlots = emptyList(),
                            rescheduleTimeSlot = "",
                            isRescheduleSlotsLoading = false,
                            errorMessage = err.message ?: "Unable to load slots for rescheduling"
                        )
                    }
                )
            }
        }
    }

    private fun confirmBooking() {
        val state = _uiState.value
        val timeText = state.selectedTimeSlot
        if (timeText.isNullOrBlank() || state.availableTimeSlotsForSelectedDate.isEmpty()) {
            _uiState.value = state.copy(errorMessage = "No appointment slot available to book on this date.")
            return
        }

        val doctorId = state.selectedDoctorId ?: state.bookingData?.doctorId
        val doctor = state.bookingData?.doctorName ?: "Dr Amelia Chen"
        val dateText = state.selectedDateIso ?: todayIso()
        val isInPerson = state.isInPerson
        val slotDuration = state.slotsForSelectedDate
            .firstOrNull { it.time == timeText }?.durationMinutes
            ?: state.bookingData?.slotDurationMinutes?.takeIf { it > 0 }
            ?: 30

        _uiState.value = state.copy(isLoading = true, errorMessage = null)

        viewModelScope.launch {
            repository.confirmAppointment(doctorId, doctor, dateText, timeText, isInPerson)
                .collect { result ->
                    result.onSuccess {
                        _uiState.value = _uiState.value.copy(
                            isLoading = false,
                            isConfirmedSuccess = true,
                            confirmationMessage = "Your $slotDuration-minute appointment with $doctor on $dateText at $timeText has been confirmed."
                        )
                        loadData(doctorId = doctorId, dateIso = dateText, slotOnly = true)
                    }.onFailure { err ->
                        _uiState.value = _uiState.value.copy(
                            isLoading = false,
                            errorMessage = err.message ?: "Booking could not be confirmed"
                        )
                        loadData(doctorId = doctorId, dateIso = dateText, slotOnly = true, preserveErrorMessage = true)
                    }
                }
        }
    }

    private fun rescheduleUpcomingAppointment(appointmentId: Int, newDate: String, newTime: String) {
        _uiState.value = _uiState.value.copy(isManagingAppointment = true, actionMessage = null, errorMessage = null)
        viewModelScope.launch {
            repository.rescheduleAppointment(appointmentId, newDate, newTime).collect { result ->
                result.fold(
                    onSuccess = { msg ->
                        _uiState.value = _uiState.value.copy(
                            isManagingAppointment = false,
                            rescheduleTarget = null,
                            rescheduleSlots = emptyList(),
                            actionMessage = msg
                        )
                        val st = _uiState.value
                        loadData(doctorId = st.selectedDoctorId, dateIso = st.selectedDateIso, slotOnly = true)
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            isManagingAppointment = false,
                            errorMessage = err.message ?: "Failed to reschedule appointment"
                        )
                        if (_uiState.value.rescheduleTarget != null) {
                            loadRescheduleSlots(newDate)
                        }
                    }
                )
            }
        }
    }

    private fun cancelUpcomingAppointment(appointmentId: Int) {
        _uiState.value = _uiState.value.copy(isManagingAppointment = true, actionMessage = null, errorMessage = null)
        viewModelScope.launch {
            repository.cancelAppointment(appointmentId).collect { result ->
                result.fold(
                    onSuccess = { msg ->
                        _uiState.value = _uiState.value.copy(
                            isManagingAppointment = false,
                            actionMessage = msg
                        )
                        val st = _uiState.value
                        loadData(doctorId = st.selectedDoctorId, dateIso = st.selectedDateIso, slotOnly = true)
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            isManagingAppointment = false,
                            errorMessage = err.message ?: "Failed to cancel appointment"
                        )
                    }
                )
            }
        }
    }

    class Factory(private val repository: AppointmentRepository) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return AppointmentsCalendarViewModel(repository) as T
        }
    }
}
