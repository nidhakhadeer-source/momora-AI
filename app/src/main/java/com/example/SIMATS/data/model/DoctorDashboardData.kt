package com.example.SIMATS.data.model

data class DoctorDashboardData(
    val doctorName: String = "",
    val clinicName: String = "",
    val dateText: String = "",
    val assignedPatientsCount: Int = 0,
    val visitsTodayCount: Int = 0,
    val upcomingVisitsCount: Int = 0,
    val completedVisitsCount: Int = 0,
    val toReviewCount: Int = 0,
    val reviewItems: List<DoctorReviewItem> = emptyList(),
    val nextAppointment: DoctorNextAppointment? = null
)

data class DoctorReviewItem(
    val id: String = "",
    val patientName: String = "",
    val gestationalAge: String = "",
    val reportType: String = ""
)

data class DoctorNextAppointment(
    val patientName: String = "",
    val timeText: String = "",
    val visitType: String = "",
    val mode: String = "",
    val futureNote: String = ""
)
