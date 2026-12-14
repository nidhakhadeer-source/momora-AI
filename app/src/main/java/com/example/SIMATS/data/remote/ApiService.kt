package com.example.SIMATS.data.remote

import com.example.SIMATS.data.model.AddDoctorData
import com.example.SIMATS.data.model.AdminDashboardData
import com.example.SIMATS.data.model.AdminSettingsData
import com.example.SIMATS.data.model.AdminSessionTimeoutData
import com.example.SIMATS.data.model.AdminSessionItem
import com.example.SIMATS.data.model.AdminProfileData
import com.example.SIMATS.data.model.AdminAuditEvent
import com.example.SIMATS.data.model.AppointmentBookingData
import com.example.SIMATS.data.model.AssignedPatientItem
import com.example.SIMATS.data.model.BabyDevelopmentData
import com.example.SIMATS.data.model.BloodPressureData
import com.example.SIMATS.data.model.ChatMessage
import com.example.SIMATS.data.model.DoctorAccountItem
import com.example.SIMATS.data.model.DoctorAdviceData
import com.example.SIMATS.data.model.DoctorPatientConversationData
import com.example.SIMATS.data.model.DoctorPatientMessageItem
import com.example.SIMATS.data.model.DoctorInboxData
import com.example.SIMATS.data.model.DoctorAvailabilityResponseData
import com.example.SIMATS.data.model.DoctorDashboardData
import com.example.SIMATS.data.model.DoctorPatientSummaryData
import com.example.SIMATS.data.model.DoctorProfileData
import com.example.SIMATS.data.model.DoctorScheduleData
import com.example.SIMATS.data.model.DispensePrescriptionResponse
import com.example.SIMATS.data.model.IssuePrescriptionRequest
import com.example.SIMATS.data.model.IssuePrescriptionResponse
import com.example.SIMATS.data.model.PatientPrescriptionItem
import com.example.SIMATS.data.model.SaveAvailabilityRequest
import com.example.SIMATS.data.model.VerifyPrescriptionResponse
import com.example.SIMATS.data.model.HealthMonitoringData
import com.example.SIMATS.data.model.MaternalMlPredictionRequest
import com.example.SIMATS.data.model.MaternalMlPredictionResponse
import com.example.SIMATS.data.model.MedicalReportItem
import com.example.SIMATS.data.model.MedicationReminderData
import com.example.SIMATS.data.model.NotificationItem
import com.example.SIMATS.data.model.NutritionPlanData
import com.example.SIMATS.data.model.PatientAccountItem
import com.example.SIMATS.data.model.PatientAdviceItem
import com.example.SIMATS.data.model.PatientDashboardData
import com.example.SIMATS.data.model.PatientHealthMonitoringData
import com.example.SIMATS.data.model.PatientMedicalHistoryData
import com.example.SIMATS.data.model.PatientProfileData
import com.example.SIMATS.data.model.PregnancyDetailsData
import com.example.SIMATS.data.model.SymptomEntryData
import com.example.SIMATS.data.model.WeightTrackerData
import okhttp3.MultipartBody
import okhttp3.RequestBody
import okhttp3.ResponseBody
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.Field
import retrofit2.http.FieldMap
import retrofit2.http.FormUrlEncoded
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.Multipart
import retrofit2.http.POST
import retrofit2.http.Part
import retrofit2.http.Query
import retrofit2.http.Streaming
import retrofit2.http.Url

data class ProfilePhotoUploadData(
    val user_id: Int? = null,
    val profile_photo: String? = null,
    val photo_url: String? = null,
    val filename: String? = null
)

interface ApiService {

    // -------------------------------------------------------------------------
    // Authentication
    // -------------------------------------------------------------------------
    @FormUrlEncoded
    @POST("auth/login.php")
    suspend fun login(
        @Field("email") email: String,
        @Field("password") password: String,
        @Field("role") role: String? = null
    ): LoginResponse

    @FormUrlEncoded
    @POST("auth/signup.php")
    suspend fun signup(
        @Field("fullName") fullName: String,
        @Field("email") email: String,
        @Field("password") password: String,
        @Field("dateOfBirth") dateOfBirth: String? = null
    ): SignUpResponse

    @POST("auth/logout.php")
    suspend fun logout(
        @retrofit2.http.Header("Authorization") authHeader: String
    ): BaseResponse

    // -------------------------------------------------------------------------
    // Patient Profile
    // -------------------------------------------------------------------------
    @GET("profile/profile_fetch.php")
    suspend fun getProfile(
        @Query("user_id") userId: Int? = null
    ): DataResponse<PatientProfileData>

    @FormUrlEncoded
    @POST("profile/profile_update.php")
    suspend fun updateProfile(
        @FieldMap fields: Map<String, String>
    ): BaseResponse

    @Multipart
    @POST("profile/profile_photo_upload.php")
    suspend fun uploadProfilePhoto(
        @Part("user_id") userId: RequestBody,
        @Part photo: MultipartBody.Part
    ): DataResponse<ProfilePhotoUploadData>

    // -------------------------------------------------------------------------
    // Patient Dashboard
    // -------------------------------------------------------------------------
    @GET("dashboard/patient_dashboard.php")
    suspend fun getPatientDashboard(
        @Query("user_id") userId: Int? = null
    ): DataResponse<PatientDashboardData>

    // -------------------------------------------------------------------------
    // Pregnancy Details
    // -------------------------------------------------------------------------
    @GET("pregnancy/pregnancy_details.php")
    suspend fun getPregnancyDetails(
        @Query("user_id") userId: Int? = null
    ): DataResponse<PregnancyDetailsData>

    @FormUrlEncoded
    @POST("pregnancy/pregnancy_details.php")
    suspend fun savePregnancyDetails(
        @Field("estimatedDueDate") edd: String,
        @Field("lastMenstrualPeriod") lmp: String? = null
    ): BaseResponse

    // -------------------------------------------------------------------------
    // Health Monitoring & Vitals
    // -------------------------------------------------------------------------
    @GET("health/vitals.php")
    suspend fun getHealthVitals(
        @Query("user_id") userId: Int? = null
    ): DataResponse<HealthMonitoringData>

    @GET("health/blood_pressure.php")
    suspend fun getBloodPressureData(
        @Query("user_id") userId: Int? = null
    ): DataResponse<BloodPressureData>

    @FormUrlEncoded
    @POST("health/blood_pressure.php")
    suspend fun saveBloodPressure(
        @Field("systolic") systolic: String,
        @Field("diastolic") diastolic: String
    ): BaseResponse

    @GET("health/weight.php")
    suspend fun getWeightData(
        @Query("user_id") userId: Int? = null
    ): DataResponse<WeightTrackerData>

    @FormUrlEncoded
    @POST("health/weight.php")
    suspend fun saveWeight(
        @Field("weight") weight: String,
        @Field("date") date: String
    ): BaseResponse

    @GET("health/symptoms.php")
    suspend fun getSymptomData(
        @Query("user_id") userId: Int? = null
    ): DataResponse<SymptomEntryData>

    @FormUrlEncoded
    @POST("health/symptoms.php")
    suspend fun saveSymptom(
        @FieldMap fields: Map<String, String>
    ): BaseResponse

    // -------------------------------------------------------------------------
    // Baby Development & Nutrition
    // -------------------------------------------------------------------------
    @GET("baby/development.php")
    suspend fun getBabyDevelopment(
        @Query("week") week: Int = 24
    ): DataResponse<BabyDevelopmentData>

    @GET("nutrition/plan.php")
    suspend fun getNutritionPlan(
        @Query("trimester") trimester: Int = 2
    ): DataResponse<NutritionPlanData>

    // -------------------------------------------------------------------------
    // Medication Reminders & Care Management
    // -------------------------------------------------------------------------
    @GET("medication/reminders.php")
    suspend fun getMedicationReminders(
        @Query("user_id") userId: Int? = null
    ): DataResponse<MedicationReminderData>

    @FormUrlEncoded
    @POST("medication/reminders.php")
    suspend fun markMedicationTaken(
        @Field("medicationId") medicationId: Int,
        @Field("action") action: String = "mark_taken"
    ): BaseResponse

    @FormUrlEncoded
    @POST("medication/reminders.php")
    suspend fun addMedication(
        @Field("action") action: String = "add",
        @Field("name") name: String,
        @Field("dosage") dosage: String,
        @Field("frequency") frequency: String,
        @Field("reminderTime") reminderTime: String,
        @Field("instructions") instructions: String?,
        @Field("startDate") startDate: String?,
        @Field("endDate") endDate: String?,
        @Field("doctorName") doctorName: String?
    ): BaseResponse

    @FormUrlEncoded
    @POST("medication/reminders.php")
    suspend fun editMedication(
        @Field("action") action: String = "edit",
        @Field("medicationId") medicationId: Int,
        @Field("name") name: String,
        @Field("dosage") dosage: String,
        @Field("frequency") frequency: String,
        @Field("reminderTime") reminderTime: String,
        @Field("instructions") instructions: String?,
        @Field("startDate") startDate: String?,
        @Field("endDate") endDate: String?,
        @Field("doctorName") doctorName: String?
    ): BaseResponse

    @FormUrlEncoded
    @POST("medication/reminders.php")
    suspend fun discontinueMedication(
        @Field("action") action: String = "discontinue",
        @Field("medicationId") medicationId: Int
    ): BaseResponse

    // -------------------------------------------------------------------------
    // Appointments & Booking
    // -------------------------------------------------------------------------
    @GET("appointments/appointments.php")
    suspend fun getAppointmentBookingData(
        @Query("user_id") userId: Int? = null,
        @Query("doctor_id") doctorId: Int? = null,
        @Query("date") date: String? = null,
        @Query("tzOffsetMinutes") tzOffsetMinutes: Int? = null
    ): DataResponse<AppointmentBookingData>

    @FormUrlEncoded
    @POST("appointments/appointments.php")
    suspend fun confirmAppointment(
        @FieldMap fields: Map<String, String>
    ): BaseResponse

    @FormUrlEncoded
    @POST("appointments/appointment_reschedule.php")
    suspend fun reschedulePatientAppointment(
        @Field("appointmentId") appointmentId: Int,
        @Field("newDate") newDate: String,
        @Field("newTime") newTime: String,
        @Field("tzOffsetMinutes") tzOffsetMinutes: Int? = null
    ): BaseResponse

    @FormUrlEncoded
    @POST("appointments/appointment_cancel.php")
    suspend fun cancelPatientAppointment(
        @Field("appointmentId") appointmentId: Int
    ): BaseResponse

    // -------------------------------------------------------------------------
    // Medical Reports
    // -------------------------------------------------------------------------
    @GET("reports/reports.php")
    suspend fun getReports(
        @Query("user_id") userId: Int? = null
    ): DataResponse<List<MedicalReportItem>>

    @FormUrlEncoded
    @POST("reports/reports.php")
    suspend fun uploadReport(
        @Field("fileName") fileName: String,
        @Field("category") category: String = "LAB_RESULTS"
    ): BaseResponse

    @Multipart
    @POST("reports/reports.php")
    suspend fun uploadMedicalReport(
        @Part file: MultipartBody.Part,
        @Part("title") title: RequestBody,
        @Part("category") category: RequestBody,
        @Part("description") description: RequestBody? = null
    ): BaseResponse

    @Streaming
    @GET("reports/download.php")
    suspend fun downloadReport(
        @Query("id") reportId: String
    ): Response<ResponseBody>

    @Streaming
    @GET
    suspend fun downloadReportFromUrl(
        @Url fileUrl: String
    ): Response<ResponseBody>

    // -------------------------------------------------------------------------
    // Notifications
    // -------------------------------------------------------------------------
    @GET("notifications/notifications.php")
    suspend fun getNotifications(
        @Query("user_id") userId: Int? = null
    ): DataResponse<List<NotificationItem>>

    @FormUrlEncoded
    @POST("notifications/notifications.php")
    suspend fun markAllNotificationsRead(
        @Field("user_id") userId: Int? = null
    ): BaseResponse

    @FormUrlEncoded
    @POST("notifications/notification_mark_read.php")
    suspend fun markNotificationRead(
        @Field("user_id") userId: Int,
        @Field("notification_id") notificationId: Int
    ): BaseResponse

    @FormUrlEncoded
    @POST("notifications/register_token.php")
    suspend fun registerDeviceToken(
        @Field("fcm_token") fcmToken: String,
        @Field("device_type") deviceType: String = "android",
        @Field("device_model") deviceModel: String? = null
    ): BaseResponse

    @FormUrlEncoded
    @POST("notifications/unregister_token.php")
    suspend fun unregisterDeviceToken(
        @Field("fcm_token") fcmToken: String,
        @Header("Authorization") authHeader: String? = null
    ): BaseResponse

    // -------------------------------------------------------------------------
    // AI Chat
    // -------------------------------------------------------------------------
    @GET("ai/chat.php")
    suspend fun getChatMessages(
        @Query("user_id") userId: Int? = null,
        @Query("conversation_id") conversationId: String? = null
    ): DataResponse<List<ChatMessage>>

    @FormUrlEncoded
    @POST("ai/chat.php")
    suspend fun sendChatMessage(
        @Field("message") message: String,
        @Field("conversation_id") conversationId: String? = null
    ): DataResponse<com.example.SIMATS.data.model.SendChatMessageData>

    @Multipart
    @POST("ai/chat.php")
    suspend fun sendChatMessageWithImage(
        @Part("message") message: RequestBody,
        @Part("conversation_id") conversationId: RequestBody?,
        @Part image: MultipartBody.Part
    ): DataResponse<com.example.SIMATS.data.model.SendChatMessageData>

    @Multipart
    @POST("ai/chat.php")
    suspend fun sendChatMessageWithAudio(
        @Part("message") message: RequestBody,
        @Part("conversation_id") conversationId: RequestBody?,
        @Part audio: MultipartBody.Part
    ): DataResponse<com.example.SIMATS.data.model.SendChatMessageData>

    @Multipart
    @POST("ai/chat.php")
    suspend fun sendChatMessageWithMedia(
        @Part("message") message: RequestBody,
        @Part("conversation_id") conversationId: RequestBody?,
        @Part image: MultipartBody.Part?,
        @Part audio: MultipartBody.Part?
    ): DataResponse<com.example.SIMATS.data.model.SendChatMessageData>

    @Multipart
    @POST("ai/transcribe.php")
    suspend fun transcribeAudio(
        @Part audio: MultipartBody.Part
    ): DataResponse<com.example.SIMATS.data.model.TranscribeResponseData>

    // -------------------------------------------------------------------------
    // Doctor Portal
    // -------------------------------------------------------------------------
    @GET("doctor/dashboard.php")
    suspend fun getDoctorDashboard(
        @Query("user_id") userId: Int? = null
    ): DataResponse<DoctorDashboardData>

    @GET("doctor/patients.php")
    suspend fun getAssignedPatients(
        @Query("page") page: Int? = 1,
        @Query("limit") limit: Int? = 10,
        @Query("user_id") userId: Int? = null
    ): DataResponse<List<AssignedPatientItem>>

    @GET("doctor/patient_history.php")
    suspend fun getPatientHistory(
        @Query("patientId") patientId: String
    ): DataResponse<PatientMedicalHistoryData>

    @GET("doctor/patient_summary.php")
    suspend fun getDoctorPatientSummary(
        @Query("patientId") patientId: String
    ): DataResponse<DoctorPatientSummaryData>

    @GET("doctor/patient_monitoring.php")
    suspend fun getPatientHealthMonitoring(
        @Query("patientId") patientId: String,
        @Query("days") days: Int? = 7
    ): DataResponse<PatientHealthMonitoringData>

    @GET("doctor/advice.php")
    suspend fun getDoctorAdviceData(
        @Query("patientId") patientId: String
    ): DataResponse<DoctorAdviceData>

    @FormUrlEncoded
    @POST("doctor/advice.php")
    suspend fun sendDoctorAdvice(
        @FieldMap fields: Map<String, String>
    ): BaseResponse

    @GET("doctor/schedule.php")
    suspend fun getDoctorSchedule(
        @Query("date") date: String? = null,
        @Query("user_id") userId: Int? = null
    ): DataResponse<DoctorScheduleData>

    @FormUrlEncoded
    @POST("doctor/appointment_reschedule.php")
    suspend fun rescheduleAppointment(
        @Field("appointmentId") appointmentId: Int,
        @Field("newDate") newDate: String,
        @Field("newTime") newTime: String
    ): BaseResponse

    @FormUrlEncoded
    @POST("doctor/appointment_confirm.php")
    suspend fun confirmDoctorAppointment(
        @Field("appointmentId") appointmentId: Int
    ): BaseResponse

    @FormUrlEncoded
    @POST("doctor/appointment_cancel.php")
    suspend fun cancelDoctorAppointment(
        @Field("appointmentId") appointmentId: Int
    ): BaseResponse

    @GET("patient/advice_fetch.php")
    suspend fun getPatientAdvice(): DataResponse<List<PatientAdviceItem>>

    // -------------------------------------------------------------------------
    // Doctor & Patient Two-Way Messaging
    // -------------------------------------------------------------------------
    @GET("messages/conversation.php")
    suspend fun getDoctorPatientConversation(
        @Query("patient_id") patientId: Int? = null,
        @Query("doctor_id") doctorId: Int? = null
    ): DataResponse<DoctorPatientConversationData>

    @FormUrlEncoded
    @POST("messages/send.php")
    suspend fun sendDoctorPatientMessage(
        @Field("message_text") messageText: String,
        @Field("subject") subject: String? = null,
        @Field("patient_id") patientId: Int? = null,
        @Field("doctor_id") doctorId: Int? = null,
        @Field("reply_to_id") replyToId: Int? = null,
        @Field("reply_to_text") replyToText: String? = null,
        @Field("reply_to_sender") replyToSender: String? = null,
        @Field("save_copy") saveCopy: Int? = null
    ): DataResponse<DoctorPatientMessageItem>

    @Multipart
    @POST("messages/send.php")
    suspend fun sendDoctorPatientMessageWithAttachment(
        @Part("message_text") messageText: RequestBody?,
        @Part("subject") subject: RequestBody?,
        @Part("patient_id") patientId: RequestBody?,
        @Part("doctor_id") doctorId: RequestBody?,
        @Part("reply_to_id") replyToId: RequestBody? = null,
        @Part("reply_to_text") replyToText: RequestBody? = null,
        @Part("reply_to_sender") replyToSender: RequestBody? = null,
        @Part("save_copy") saveCopy: RequestBody? = null,
        @Part file: MultipartBody.Part
    ): DataResponse<DoctorPatientMessageItem>

    @GET("messages/doctor_inbox.php")
    suspend fun getDoctorInbox(): DataResponse<DoctorInboxData>

    @Streaming
    @GET("messages/download_attachment.php")
    suspend fun downloadMessageAttachment(
        @Query("id") messageId: Int
    ): Response<ResponseBody>

    @GET("doctor/availability.php")
    suspend fun getDoctorAvailability(): DataResponse<DoctorAvailabilityResponseData>

    @POST("doctor/availability.php")
    suspend fun saveDoctorAvailability(
        @Body request: SaveAvailabilityRequest
    ): BaseResponse

    @GET("doctor/profile_fetch.php")
    suspend fun getDoctorProfile(
        @Query("user_id") userId: Int? = null
    ): DataResponse<DoctorProfileData>

    @FormUrlEncoded
    @POST("doctor/profile_update.php")
    suspend fun updateDoctorProfile(
        @Query("user_id") userId: Int? = null,
        @FieldMap fields: Map<String, String>
    ): DataResponse<DoctorProfileData>

    // -------------------------------------------------------------------------
    // Admin Portal
    // -------------------------------------------------------------------------
    @GET("admin/dashboard.php")
    suspend fun getAdminDashboard(
        @Query("user_id") userId: Int? = null
    ): DataResponse<AdminDashboardData>

    @GET("admin/doctors.php?action=form")
    suspend fun getAddDoctorFormData(): DataResponse<AddDoctorData>

    @FormUrlEncoded
    @POST("admin/doctors.php?action=create")
    suspend fun createDoctorAccount(
        @FieldMap fields: Map<String, String>
    ): BaseResponse

    @GET("admin/doctors.php")
    suspend fun getManageDoctors(): DataResponse<List<DoctorAccountItem>>

    @FormUrlEncoded
    @POST("admin/doctors.php?action=toggle")
    suspend fun toggleDoctorStatus(
        @Field("doctorId") doctorId: String
    ): BaseResponse

    @FormUrlEncoded
    @POST("admin/doctors.php?action=update")
    suspend fun updateDoctorDetails(
        @Field("doctorId") doctorId: String,
        @Field("name") name: String,
        @Field("email") email: String,
        @Field("specialty") specialty: String,
        @Field("licenseId") licenseId: String,
        @Field("clinic") clinic: String
    ): BaseResponse

    @GET("admin/patients.php")
    suspend fun getManagePatients(): DataResponse<List<PatientAccountItem>>

    @FormUrlEncoded
    @POST("admin/patients.php?action=toggle")
    suspend fun togglePatientAccess(
        @Field("patientId") patientId: String
    ): BaseResponse

    @GET("admin/settings.php")
    suspend fun getAdminSettings(): DataResponse<AdminSettingsData>

    @POST("admin/settings.php")
    suspend fun adminLogout(): BaseResponse

    @FormUrlEncoded
    @POST("admin/change_password.php")
    suspend fun adminChangePassword(
        @Field("currentPassword") currentPassword: String,
        @Field("newPassword") newPassword: String,
        @Field("confirmPassword") confirmPassword: String
    ): BaseResponse

    @GET("admin/session_timeout.php")
    suspend fun getAdminSessionTimeout(): DataResponse<AdminSessionTimeoutData>

    @FormUrlEncoded
    @POST("admin/session_timeout.php")
    suspend fun setAdminSessionTimeout(
        @Field("minutes") minutes: Int
    ): BaseResponse

    @GET("admin/sessions.php")
    suspend fun getAdminSessions(): DataResponse<List<AdminSessionItem>>

    @FormUrlEncoded
    @POST("admin/sessions.php")
    suspend fun revokeAdminSession(
        @Field("action") action: String = "revoke",
        @Field("sessionId") sessionId: Int
    ): BaseResponse

    @GET("admin/profile.php")
    suspend fun getAdminProfile(): DataResponse<AdminProfileData>

    @GET("admin/audit.php")
    suspend fun getAdminAuditTrail(): DataResponse<List<AdminAuditEvent>>

    // -------------------------------------------------------------------------
    // E-Prescription Workflow
    // -------------------------------------------------------------------------
    @POST("eprescription/issue.php")
    suspend fun issuePrescription(
        @Body request: IssuePrescriptionRequest
    ): IssuePrescriptionResponse

    @GET("eprescription/patient_prescriptions.php")
    suspend fun getPatientPrescriptions(): DataResponse<List<PatientPrescriptionItem>>

    @FormUrlEncoded
    @POST("eprescription/verify.php")
    suspend fun verifyPrescription(
        @Field("verification_code") verificationCode: String
    ): VerifyPrescriptionResponse

    @FormUrlEncoded
    @POST("eprescription/dispense.php")
    suspend fun dispensePrescription(
        @Field("verification_code") verificationCode: String,
        @Field("pharmacy_name") pharmacyName: String,
        @Field("pharmacist_name") pharmacistName: String
    ): DispensePrescriptionResponse

    // -------------------------------------------------------------------------
    // Maternal Health ML Assessment
    // -------------------------------------------------------------------------
    @POST("ml_prediction/predict.php")
    suspend fun predictMaternalRisk(
        @Body request: MaternalMlPredictionRequest
    ): MaternalMlPredictionResponse
}
