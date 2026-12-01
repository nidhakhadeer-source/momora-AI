package com.example.SIMATS.data.model

data class AppointmentBookingData(
    val doctorName: String,
    val doctorSpecialty: String,
    val monthTitle: String,
    val availableDates: List<CalendarDateItem>,
    val availableTimeSlots: List<String>,
    val defaultType: String,
    val defaultLocationNotes: String,
    val upcomingAppointments: List<UpcomingAppointmentItem> = emptyList()
)

data class CalendarDateItem(
    val dayOfWeek: String,
    val dayOfMonth: Int,
    val isSelected: Boolean
)

data class UpcomingAppointmentItem(
    val id: Int,
    val doctorId: Int? = null,
    val doctorName: String = "",
    val appointmentDate: String = "",
    val appointmentTime: String = "",
    val formattedDate: String = "",
    val isInPerson: Boolean = true,
    val appointmentType: String = "Antenatal Consultation",
    val locationNotes: String = "",
    val status: String = "Confirmed"
)
