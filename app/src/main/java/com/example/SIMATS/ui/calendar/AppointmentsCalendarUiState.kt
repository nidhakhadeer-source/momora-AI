package com.example.SIMATS.ui.calendar

import com.example.SIMATS.data.model.AppointmentBookingData
import com.example.SIMATS.data.model.AppointmentSlotItem
import com.example.SIMATS.data.model.UpcomingAppointmentItem

data class AppointmentsCalendarUiState(
    val bookingData: AppointmentBookingData? = null,
    val isInPerson: Boolean = true,
    val selectedDoctorId: Int? = null,
    val selectedDateIso: String? = null,
    val selectedDayOfMonth: Int? = null,
    val selectedDayOfWeek: String? = null,
    val selectedMonthTitle: String? = null,
    val selectedTimeSlot: String? = null,
    val availableTimeSlotsForSelectedDate: List<String> = emptyList(),
    val slotsForSelectedDate: List<AppointmentSlotItem> = emptyList(),
    val isSlotsLoading: Boolean = false,
    val monthOffset: Int = 0,
    val selectedNavIndex: Int = 3,
    val isLoading: Boolean = false,
    val isManagingAppointment: Boolean = false,
    val isConfirmedSuccess: Boolean = false,
    val confirmationMessage: String? = null,
    val actionMessage: String? = null,
    val errorMessage: String? = null,
    val rescheduleTarget: UpcomingAppointmentItem? = null,
    val rescheduleDateIso: String = "",
    val rescheduleTimeSlot: String = "",
    val rescheduleSlots: List<AppointmentSlotItem> = emptyList(),
    val isRescheduleSlotsLoading: Boolean = false
)
