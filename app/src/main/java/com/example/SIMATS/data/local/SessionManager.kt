package com.example.SIMATS.data.local

import android.content.Context
import android.content.SharedPreferences
import com.example.SIMATS.data.model.UserRole
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

object SessionManager {
    private const val PREF_NAME = "momora_session_pref"
    private const val KEY_TOKEN = "key_auth_token"
    private const val KEY_USER_ID = "key_user_id"
    private const val KEY_NAME = "key_user_name"
    private const val KEY_EMAIL = "key_user_email"
    private const val KEY_ROLE = "key_user_role"
    private const val KEY_PATIENT_CODE = "key_patient_code"
    private const val KEY_DOCTOR_NAME = "key_doctor_name"
    private const val KEY_EXPIRES_AT = "key_auth_expires_at"
    private const val KEY_ONBOARDING_COMPLETED = "key_onboarding_completed"
    private const val KEY_PHONE = "key_user_phone"
    private const val KEY_GENDER = "key_user_gender"
    private const val KEY_DOB = "key_user_dob"
    private const val KEY_BLOOD_GROUP = "key_user_blood_group"
    private const val KEY_ADDRESS = "key_user_address"
    private const val KEY_PHOTO_URL = "key_user_photo_url"
    private const val KEY_DOCTOR_LOCAL_PHOTO_PATH = "key_doctor_local_photo_path"
    private const val KEY_REMINDER_MEDICATION = "key_reminder_medication"
    private const val KEY_REMINDER_APPOINTMENTS = "key_reminder_appointments"
    private const val KEY_REMINDER_WEEKLY_UPDATES = "key_reminder_weekly_updates"
    private const val KEY_APP_THEME = "key_app_theme" // "SYSTEM", "LIGHT", "DARK"
    private const val KEY_ADMIN_NOTIFICATIONS_ENABLED = "key_admin_notifications_enabled"
    private const val KEY_LAST_SHOWN_NOTIFICATION_ID = "key_last_shown_notification_id"

    @Volatile
    private var sharedPreferences: SharedPreferences? = null

    // In-memory fallback if preferences not yet initialized
    private var memToken: String? = null
    private var memUserId: Int = 0
    private var memName: String = ""
    private var memEmail: String = ""
    private var memRole: UserRole = UserRole.PATIENT
    private var memPatientCode: String = ""
    private var memDoctorName: String = ""
    private var memExpiresAt: String? = null
    private var memPhone: String? = null
    private var memGender: String = "Female"
    private var memDob: String = "14 May 1997"
    private var memBloodGroup: String = "O positive"
    private var memAddress: String? = null
    private var memPhotoUrl: String? = null
    private var memDoctorLocalPhotoPath: String? = null
    private var memAppTheme: String = "SYSTEM"

    private val _themeFlow = MutableStateFlow("SYSTEM")
    val themeFlow: StateFlow<String> = _themeFlow.asStateFlow()

    private val _doctorPhotoFlow = MutableStateFlow<String?>(null)
    val doctorPhotoFlow: StateFlow<String?> = _doctorPhotoFlow.asStateFlow()

    private val _patientPhotoFlow = MutableStateFlow<String?>(null)
    val patientPhotoFlow: StateFlow<String?> = _patientPhotoFlow.asStateFlow()

    private val _sessionExpiredEvent = MutableSharedFlow<Unit>(extraBufferCapacity = 1)
    val sessionExpiredEvent: SharedFlow<Unit> = _sessionExpiredEvent.asSharedFlow()

    fun notifySessionExpired() {
        clearSession()
        _sessionExpiredEvent.tryEmit(Unit)
    }

    fun init(context: Context) {
        if (sharedPreferences == null) {
            sharedPreferences = context.applicationContext.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            val savedTheme = sharedPreferences?.getString(KEY_APP_THEME, "SYSTEM") ?: "SYSTEM"
            memAppTheme = savedTheme
            _themeFlow.value = savedTheme

            memPhone = sharedPreferences?.getString(KEY_PHONE, null)
            memAddress = sharedPreferences?.getString(KEY_ADDRESS, null)
            memGender = sharedPreferences?.getString(KEY_GENDER, "Female") ?: "Female"
            memDob = sharedPreferences?.getString(KEY_DOB, "14 May 1997") ?: "14 May 1997"
            memBloodGroup = sharedPreferences?.getString(KEY_BLOOD_GROUP, "O positive") ?: "O positive"

            val localPath = sharedPreferences?.getString(KEY_DOCTOR_LOCAL_PHOTO_PATH, null)
            val remoteUrl = sharedPreferences?.getString(KEY_PHOTO_URL, null)
            memDoctorLocalPhotoPath = localPath
            memPhotoUrl = remoteUrl
            val effectivePhoto = if (!localPath.isNullOrBlank() && java.io.File(localPath).exists()) {
                localPath
            } else {
                remoteUrl
            }
            _doctorPhotoFlow.value = effectivePhoto
            _patientPhotoFlow.value = remoteUrl
        }
    }

    fun saveSession(
        token: String?,
        userId: Int,
        name: String,
        email: String,
        role: String,
        patientCode: String? = null,
        doctorName: String? = null,
        expiresAt: String? = null
    ) {
        memToken = token
        memUserId = userId
        memName = name
        memEmail = email
        memExpiresAt = expiresAt
        memRole = when (role.lowercase()) {
            "doctor" -> UserRole.DOCTOR
            "admin" -> UserRole.ADMIN
            else -> UserRole.PATIENT
        }
        memPatientCode = patientCode ?: "P-$userId"
        memDoctorName = doctorName ?: "Dr Amelia Chen"

        sharedPreferences?.let { prefs ->
            prefs.edit()
                .putString(KEY_TOKEN, token)
                .putInt(KEY_USER_ID, userId)
                .putString(KEY_NAME, name)
                .putString(KEY_EMAIL, email)
                .putString(KEY_ROLE, role)
                .putString(KEY_PATIENT_CODE, memPatientCode)
                .putString(KEY_DOCTOR_NAME, memDoctorName)
                .putString(KEY_EXPIRES_AT, expiresAt)
                .putBoolean(KEY_ONBOARDING_COMPLETED, true)
                .commit()
        }
        FcmTokenManager.syncTokenWithBackend()
        RealtimeNotificationMonitor.onSessionChanged()
    }

    fun getToken(): String? {
        return sharedPreferences?.getString(KEY_TOKEN, memToken) ?: memToken
    }

    fun getUserId(): Int {
        return sharedPreferences?.getInt(KEY_USER_ID, memUserId) ?: memUserId
    }

    fun getUserName(): String {
        return sharedPreferences?.getString(KEY_NAME, memName) ?: memName
    }

    fun getUserEmail(): String {
        return sharedPreferences?.getString(KEY_EMAIL, memEmail) ?: memEmail
    }

    fun getUserRole(): UserRole {
        val roleStr = sharedPreferences?.getString(KEY_ROLE, null)
        return if (roleStr != null) {
            when (roleStr.lowercase()) {
                "doctor" -> UserRole.DOCTOR
                "admin" -> UserRole.ADMIN
                else -> UserRole.PATIENT
            }
        } else {
            memRole
        }
    }

    fun getPatientCode(): String {
        return sharedPreferences?.getString(KEY_PATIENT_CODE, memPatientCode) ?: memPatientCode
    }

    fun getDoctorName(): String {
        return sharedPreferences?.getString(KEY_DOCTOR_NAME, memDoctorName) ?: memDoctorName
    }

    fun getExpiresAt(): String? {
        return sharedPreferences?.getString(KEY_EXPIRES_AT, memExpiresAt) ?: memExpiresAt
    }

    fun isTokenExpired(): Boolean {
        val expiresAtStr = getExpiresAt()?.trim()
        if (expiresAtStr.isNullOrEmpty()) {
            return false
        }
        val cleanStr = expiresAtStr.replace("T", " ").substringBefore(".")
        return try {
            val sdf = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).apply {
                timeZone = TimeZone.getDefault()
            }
            val expiryDate = sdf.parse(cleanStr)
            val now = Date()
            expiryDate != null && expiryDate.before(now)
        } catch (_: Exception) {
            false
        }
    }

    fun isOnboardingCompleted(): Boolean {
        return sharedPreferences?.getBoolean(KEY_ONBOARDING_COMPLETED, false) ?: false
    }

    fun setOnboardingCompleted(completed: Boolean) {
        sharedPreferences?.let { prefs ->
            prefs.edit()
                .putBoolean(KEY_ONBOARDING_COMPLETED, completed)
                .commit()
        }
    }

    fun getPhone(): String? {
        return sharedPreferences?.getString(KEY_PHONE, memPhone) ?: memPhone
    }

    fun getGender(): String {
        return sharedPreferences?.getString(KEY_GENDER, memGender) ?: memGender
    }

    fun getDateOfBirth(): String {
        return sharedPreferences?.getString(KEY_DOB, memDob) ?: memDob
    }

    fun getBloodGroup(): String {
        return sharedPreferences?.getString(KEY_BLOOD_GROUP, memBloodGroup) ?: memBloodGroup
    }

    fun getAddress(): String? {
        return sharedPreferences?.getString(KEY_ADDRESS, memAddress) ?: memAddress
    }

    fun getPhotoUrl(): String? {
        return sharedPreferences?.getString(KEY_PHOTO_URL, memPhotoUrl) ?: memPhotoUrl
    }

    fun setPhotoUrl(url: String?) {
        memPhotoUrl = url
        sharedPreferences?.let { prefs ->
            prefs.edit()
                .putString(KEY_PHOTO_URL, url)
                .commit()
        }
        _doctorPhotoFlow.value = getDoctorPhoto()
        _patientPhotoFlow.value = url
    }

    fun getDoctorPhoto(): String? {
        val local = sharedPreferences?.getString(KEY_DOCTOR_LOCAL_PHOTO_PATH, memDoctorLocalPhotoPath) ?: memDoctorLocalPhotoPath
        if (!local.isNullOrBlank() && java.io.File(local).exists()) {
            return local
        }
        return getPhotoUrl()
    }

    fun setDoctorLocalPhotoPath(path: String?) {
        memDoctorLocalPhotoPath = path
        sharedPreferences?.let { prefs ->
            prefs.edit()
                .putString(KEY_DOCTOR_LOCAL_PHOTO_PATH, path)
                .commit()
        }
        _doctorPhotoFlow.value = path ?: getPhotoUrl()
    }

    fun setDoctorPhoto(urlOrPath: String?) {
        if (urlOrPath != null && (urlOrPath.startsWith("/") || urlOrPath.startsWith("file://"))) {
            setDoctorLocalPhotoPath(urlOrPath.removePrefix("file://"))
        } else {
            setPhotoUrl(urlOrPath)
            _doctorPhotoFlow.value = getDoctorPhoto()
        }
    }

    fun saveUserProfileDetails(
        phone: String? = null,
        gender: String? = null,
        address: String? = null,
        photoUrl: String? = null,
        dob: String? = null,
        bloodGroup: String? = null
    ) {
        if (!phone.isNullOrBlank()) memPhone = phone
        if (!gender.isNullOrBlank()) memGender = gender
        if (!address.isNullOrBlank()) memAddress = address
        if (!photoUrl.isNullOrBlank()) {
            memPhotoUrl = photoUrl
            _patientPhotoFlow.value = photoUrl
        }
        if (!dob.isNullOrBlank()) memDob = dob
        if (!bloodGroup.isNullOrBlank()) memBloodGroup = bloodGroup

        sharedPreferences?.let { prefs ->
            val editor = prefs.edit()
            if (!phone.isNullOrBlank()) editor.putString(KEY_PHONE, phone)
            if (!gender.isNullOrBlank()) editor.putString(KEY_GENDER, gender)
            if (!address.isNullOrBlank()) editor.putString(KEY_ADDRESS, address)
            if (!photoUrl.isNullOrBlank()) editor.putString(KEY_PHOTO_URL, photoUrl)
            if (!dob.isNullOrBlank()) editor.putString(KEY_DOB, dob)
            if (!bloodGroup.isNullOrBlank()) editor.putString(KEY_BLOOD_GROUP, bloodGroup)
            editor.commit()
        }
    }

    fun isLoggedIn(): Boolean {
        val token = getToken()
        val userId = getUserId()
        if (token.isNullOrBlank() || userId <= 0) {
            return false
        }
        if (isTokenExpired()) {
            clearSession()
            return false
        }
        return true
    }

    fun clearSession() {
        RealtimeNotificationMonitor.stop()
        FcmTokenManager.unregisterToken()
        com.example.SIMATS.ui.duedate.PregnancyDataHolder.clear()
        memToken = null
        memUserId = 0
        memName = ""
        memEmail = ""
        memExpiresAt = null
        memPhone = null
        memGender = "Female"
        memDob = "14 May 1997"
        memBloodGroup = "O positive"
        memAddress = null
        memPhotoUrl = null
        memDoctorLocalPhotoPath = null
        _doctorPhotoFlow.value = null
        _patientPhotoFlow.value = null
        memRole = UserRole.PATIENT
        sharedPreferences?.let { prefs ->
            prefs.edit()
                .remove(KEY_TOKEN)
                .remove(KEY_USER_ID)
                .remove(KEY_NAME)
                .remove(KEY_EMAIL)
                .remove(KEY_ROLE)
                .remove(KEY_PATIENT_CODE)
                .remove(KEY_DOCTOR_NAME)
                .remove(KEY_EXPIRES_AT)
                .remove(KEY_ONBOARDING_COMPLETED)
                .remove(KEY_PHONE)
                .remove(KEY_GENDER)
                .remove(KEY_DOB)
                .remove(KEY_BLOOD_GROUP)
                .remove(KEY_ADDRESS)
                .remove(KEY_PHOTO_URL)
                .remove(KEY_DOCTOR_LOCAL_PHOTO_PATH)
                .commit()
        }
    }

    fun getReminderMedication(): Boolean {
        return sharedPreferences?.getBoolean(KEY_REMINDER_MEDICATION, true) ?: true
    }

    fun setReminderMedication(enabled: Boolean) {
        sharedPreferences?.edit()?.putBoolean(KEY_REMINDER_MEDICATION, enabled)?.commit()
    }

    fun getReminderAppointments(): Boolean {
        return sharedPreferences?.getBoolean(KEY_REMINDER_APPOINTMENTS, true) ?: true
    }

    fun getReminderWeeklyUpdates(): Boolean {
        return sharedPreferences?.getBoolean(KEY_REMINDER_WEEKLY_UPDATES, true) ?: true
    }

    fun saveReminderPreferences(medication: Boolean, appointments: Boolean, weeklyUpdates: Boolean) {
        sharedPreferences?.let { prefs ->
            prefs.edit()
                .putBoolean(KEY_REMINDER_MEDICATION, medication)
                .putBoolean(KEY_REMINDER_APPOINTMENTS, appointments)
                .putBoolean(KEY_REMINDER_WEEKLY_UPDATES, weeklyUpdates)
                .commit()
        }
    }

    fun getReminderSummary(): String {
        val med = getReminderMedication()
        val appt = getReminderAppointments()
        val weekly = getReminderWeeklyUpdates()
        val active = mutableListOf<String>()
        if (med) active.add("Medication")
        if (appt) active.add("Appointment")
        if (weekly) active.add("Weekly baby-development")
        return when {
            active.size == 3 -> "Medication, appointment and weekly updates"
            active.isNotEmpty() -> active.joinToString(" · ")
            else -> "All reminders disabled"
        }
    }

    fun getAppTheme(): String {
        return sharedPreferences?.getString(KEY_APP_THEME, memAppTheme) ?: memAppTheme
    }

    fun setAppTheme(theme: String) {
        memAppTheme = theme
        _themeFlow.value = theme
        sharedPreferences?.let { prefs ->
            prefs.edit()
                .putString(KEY_APP_THEME, theme)
                .commit()
        }
    }

    fun isAdminNotificationsEnabled(): Boolean {
        return sharedPreferences?.getBoolean(KEY_ADMIN_NOTIFICATIONS_ENABLED, false) ?: false
    }

    fun setAdminNotificationsEnabled(enabled: Boolean) {
        sharedPreferences?.let { prefs ->
            prefs.edit()
                .putBoolean(KEY_ADMIN_NOTIFICATIONS_ENABLED, enabled)
                .commit()
        }
    }

    fun getLastShownNotificationId(): Int {
        return getLastShownNotificationIdForUser(getUserId())
    }

    fun setLastShownNotificationId(id: Int) {
        setLastShownNotificationIdForUser(getUserId(), id)
    }

    fun getLastShownNotificationIdForUser(userId: Int): Int {
        if (userId <= 0) return 0
        val scopedKey = "${KEY_LAST_SHOWN_NOTIFICATION_ID}_u_$userId"
        return sharedPreferences?.getInt(scopedKey, 0) ?: 0
    }

    fun setLastShownNotificationIdForUser(userId: Int, id: Int) {
        if (userId <= 0) return
        val scopedKey = "${KEY_LAST_SHOWN_NOTIFICATION_ID}_u_$userId"
        sharedPreferences?.let { prefs ->
            prefs.edit()
                .putInt(scopedKey, id)
                .commit()
        }
    }

    fun isNotificationWatermarkSeeded(userId: Int): Boolean {
        if (userId <= 0) return false
        return sharedPreferences?.getBoolean("key_notif_seeded_u_$userId", false) ?: false
    }

    fun setNotificationWatermarkSeeded(userId: Int, seeded: Boolean) {
        if (userId <= 0) return
        sharedPreferences?.let { prefs ->
            prefs.edit()
                .putBoolean("key_notif_seeded_u_$userId", seeded)
                .commit()
        }
    }

    fun hasNotificationBeenShown(userId: Int, dedupKey: String): Boolean {
        if (userId <= 0 || dedupKey.isBlank()) return false
        val raw = sharedPreferences?.getString("key_shown_notif_keys_u_$userId", "") ?: ""
        if (raw.isBlank()) return false
        return raw.split(",").any { it == dedupKey }
    }

    fun markNotificationShown(userId: Int, dedupKey: String) {
        if (userId <= 0 || dedupKey.isBlank()) return
        sharedPreferences?.let { prefs ->
            val key = "key_shown_notif_keys_u_$userId"
            val existing = (prefs.getString(key, "") ?: "")
                .split(",")
                .filter { it.isNotBlank() }
                .toMutableList()
            if (!existing.contains(dedupKey)) {
                existing.add(dedupKey)
                val trimmed = if (existing.size > 120) {
                    existing.takeLast(120)
                } else {
                    existing
                }
                prefs.edit().putString(key, trimmed.joinToString(",")).commit()
            }
        }
    }
}
