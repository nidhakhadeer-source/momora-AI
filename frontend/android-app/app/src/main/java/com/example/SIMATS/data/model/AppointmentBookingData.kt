package com.example.SIMATS.data.model

data class AppointmentBookingData(
    val doctorId: Int? = null,
    val assignedDoctorId: Int? = null,
    val doctorName: String,
    val doctorSpecialty: String,
    val doctors: List<BookingDoctorItem> = emptyList(),
    val monthTitle: String,
    val selectedDate: String? = null,
    val slotDurationMinutes: Int = 30,
    val availableDates: List<CalendarDateItem>,
    val availableTimeSlots: List<String>,
    val slots: List<AppointmentSlotItem> = emptyList(),
    val totalScheduledSlots: Int = 0,
    val availableCount: Int = 0,
    val defaultType: String,
    val defaultLocationNotes: String,
    val upcomingAppointments: List<UpcomingAppointmentItem> = emptyList()
)

data class BookingDoctorItem(
    val id: Int,
    val name: String,
    val specialty: String = "",
    val clinic: String = ""
)

data class AppointmentSlotItem(
    val time: String,
    val endTime: String = "",
    val label: String = "",
    val rangeLabel: String = "",
    val durationMinutes: Int = 30,
    val isBooked: Boolean = false,
    val isPast: Boolean = false,
    val isAvailable: Boolean = true,
    val status: String = "available"
)

data class CalendarDateItem(
    val date: String? = null,
    val weekday: String? = null,
    val dayOfWeek: String,
    val dayOfMonth: Int,
    val availableCount: Int? = null,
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
