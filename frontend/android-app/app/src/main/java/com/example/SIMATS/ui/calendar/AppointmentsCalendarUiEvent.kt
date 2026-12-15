package com.example.SIMATS.ui.calendar

import com.example.SIMATS.data.model.UpcomingAppointmentItem

sealed interface AppointmentsCalendarUiEvent {
    data class OnVisitTypeToggled(val isInPerson: Boolean) : AppointmentsCalendarUiEvent
    data class OnDoctorSelected(val doctorId: Int) : AppointmentsCalendarUiEvent
    data class OnDateSelected(val dayOfMonth: Int) : AppointmentsCalendarUiEvent
    data class OnDateIsoSelected(val dateIso: String) : AppointmentsCalendarUiEvent
    data class OnTimeSlotSelected(val timeSlot: String) : AppointmentsCalendarUiEvent
    data class OnNavTabSelected(val index: Int) : AppointmentsCalendarUiEvent
    data object OnConfirmAppointmentClicked : AppointmentsCalendarUiEvent
    data class OnOpenRescheduleDialog(val appointment: UpcomingAppointmentItem) : AppointmentsCalendarUiEvent
    data class OnRescheduleDateSelected(val dateIso: String) : AppointmentsCalendarUiEvent
    data class OnRescheduleSlotSelected(val timeSlot: String) : AppointmentsCalendarUiEvent
    data object OnDismissRescheduleDialog : AppointmentsCalendarUiEvent
    data object OnConfirmRescheduleDialog : AppointmentsCalendarUiEvent
    data class OnRescheduleUpcomingAppointment(
        val appointmentId: Int,
        val newDate: String,
        val newTime: String
    ) : AppointmentsCalendarUiEvent
    data class OnCancelUpcomingAppointment(val appointmentId: Int) : AppointmentsCalendarUiEvent
    data object OnClearActionMessage : AppointmentsCalendarUiEvent
    data object OnDismissConfirmationDialog : AppointmentsCalendarUiEvent
    data object OnNextMonthClicked : AppointmentsCalendarUiEvent
    data object OnBackClicked : AppointmentsCalendarUiEvent
    data object OnNotificationClicked : AppointmentsCalendarUiEvent
    data object OnRetryClicked : AppointmentsCalendarUiEvent
}
