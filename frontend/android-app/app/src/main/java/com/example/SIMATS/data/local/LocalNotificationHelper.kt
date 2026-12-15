package com.example.SIMATS.data.local

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.example.SIMATS.MainActivity
import com.example.SIMATS.R
import com.example.SIMATS.data.model.NotificationItem
import com.example.SIMATS.data.model.UserRole

object LocalNotificationHelper {
    const val CHANNEL_ID_LEGACY = "momora_alerts"
    const val CHANNEL_NAME_LEGACY = "Momora AI Alerts"
    const val CHANNEL_ID_HEADS_UP_LEGACY = "momora_heads_up_alerts"
    const val CHANNEL_NAME_HEADS_UP_LEGACY = "Momora AI Priority Alerts"

    // Versioned HIGH Importance Channels for Android Heads-Up Popup Notifications
    const val CHANNEL_ID_MEDICATION = "momora_medication_channel_v2"
    const val CHANNEL_NAME_MEDICATION = "Momora Medication Reminders"

    const val CHANNEL_ID_MESSAGES = "momora_messages_channel_v2"
    const val CHANNEL_NAME_MESSAGES = "Momora Messages & Consultations"

    const val CHANNEL_ID_APPOINTMENTS = "momora_appointments_channel_v2"
    const val CHANNEL_NAME_APPOINTMENTS = "Momora Appointment Alerts"

    const val CHANNEL_ID_HEADS_UP = "momora_heads_up_alerts_v2"
    const val CHANNEL_NAME_HEADS_UP = "Momora Priority Alerts"

    const val CHANNEL_ID = CHANNEL_ID_HEADS_UP
    const val CHANNEL_NAME = CHANNEL_NAME_HEADS_UP
    const val NOTIFICATION_ID_ADMIN_ALERT = 1001

    @Volatile
    private var appContext: Context? = null

    private val dedupLock = Any()

    fun init(context: Context) {
        val app = context.applicationContext
        appContext = app
        createNotificationChannel(app)
    }

    fun createNotificationChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return

            val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            val audioAttributes = android.media.AudioAttributes.Builder()
                .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION)
                .build()

            // 1. Preserve legacy channels
            val legacyChannel = NotificationChannel(
                CHANNEL_ID_LEGACY,
                CHANNEL_NAME_LEGACY,
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Momora AI alerts and updates (standard)"
            }
            manager.createNotificationChannel(legacyChannel)

            // 2. High-Importance Medication Channel (Heads-Up)
            val medChannel = NotificationChannel(
                CHANNEL_ID_MEDICATION,
                CHANNEL_NAME_MEDICATION,
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Medication dose reminders and administration alerts"
                enableLights(true)
                lightColor = android.graphics.Color.argb(255, 124, 77, 255)
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 300, 200, 300)
                setSound(soundUri, audioAttributes)
                lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
                setShowBadge(true)
            }
            manager.createNotificationChannel(medChannel)

            // 3. High-Importance Messages & Advice Channel (Heads-Up)
            val messagesChannel = NotificationChannel(
                CHANNEL_ID_MESSAGES,
                CHANNEL_NAME_MESSAGES,
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Clinical patient-doctor messaging and advice alerts"
                enableLights(true)
                lightColor = android.graphics.Color.argb(255, 124, 77, 255)
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 250, 150, 250)
                setSound(soundUri, audioAttributes)
                lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
                setShowBadge(true)
            }
            manager.createNotificationChannel(messagesChannel)

            // 4. High-Importance Appointments Channel (Heads-Up)
            val apptChannel = NotificationChannel(
                CHANNEL_ID_APPOINTMENTS,
                CHANNEL_NAME_APPOINTMENTS,
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Maternity clinic appointments and scheduling alerts"
                enableLights(true)
                lightColor = android.graphics.Color.argb(255, 124, 77, 255)
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 250, 200, 250)
                setSound(soundUri, audioAttributes)
                lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
                setShowBadge(true)
            }
            manager.createNotificationChannel(apptChannel)

            // 5. High-Importance General Heads-Up Priority Channel
            val headsUpChannel = NotificationChannel(
                CHANNEL_ID_HEADS_UP,
                CHANNEL_NAME_HEADS_UP,
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Momora AI real-time heads-up alerts and notifications"
                enableLights(true)
                lightColor = android.graphics.Color.argb(255, 124, 77, 255)
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 250, 150, 250)
                setSound(soundUri, audioAttributes)
                lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
                setShowBadge(true)
            }
            manager.createNotificationChannel(headsUpChannel)
        }
    }

    fun postHeadsUpNotification(
        context: Context,
        title: String,
        subtitle: String,
        targetScreen: String = "notifications",
        targetRole: String? = null,
        notificationId: String = System.currentTimeMillis().toString(),
        type: String = "REMINDER",
        patientId: String? = null,
        patientName: String? = null,
        recipientUserId: Int? = null,
        senderId: Int? = null,
        doctorId: String? = null,
        doctorName: String? = null,
        messageId: String? = null,
        appointmentId: String? = null,
        appointmentDate: String? = null,
        appointmentEvent: String? = null
    ) {
        createNotificationChannel(context)

        // 1. Security verification: user must be logged in and recipient identity/role must match
        if (!SessionManager.isLoggedIn()) return
        val currentUserId = SessionManager.getUserId()
        val currentRole = SessionManager.getUserRole()

        if (recipientUserId != null && recipientUserId > 0 && recipientUserId != currentUserId) {
            return
        }
        if (senderId != null && senderId > 0 && senderId == currentUserId) {
            return
        }
        if (!targetRole.isNullOrBlank()) {
            val matches = when (currentRole) {
                UserRole.PATIENT -> targetRole.equals("patient", ignoreCase = true)
                UserRole.DOCTOR -> targetRole.equals("doctor", ignoreCase = true)
                UserRole.ADMIN -> targetRole.equals("admin", ignoreCase = true)
            }
            if (!matches) return
        }

        // 2. Synchronized duplicate prevention across FCM, foreground polling, and background jobs
        val numericNotifId = notificationId.toIntOrNull()
        val dedupKey = when {
            numericNotifId != null && numericNotifId > 0 -> "notif_$numericNotifId"
            !messageId.isNullOrBlank() -> "msg_$messageId"
            else -> "hash_${title}_${subtitle}_${patientId.orEmpty()}".hashCode().toString()
        }
        val apptDedupKey = if (!appointmentId.isNullOrBlank() && !appointmentEvent.isNullOrBlank()) {
            "appt_${appointmentId}_${appointmentEvent}"
        } else {
            null
        }

        synchronized(dedupLock) {
            if (SessionManager.hasNotificationBeenShown(currentUserId, dedupKey)) {
                return
            }
            if (!messageId.isNullOrBlank() && SessionManager.hasNotificationBeenShown(currentUserId, "msg_$messageId")) {
                return
            }
            if (apptDedupKey != null && SessionManager.hasNotificationBeenShown(currentUserId, apptDedupKey)) {
                return
            }
            SessionManager.markNotificationShown(currentUserId, dedupKey)
            if (!messageId.isNullOrBlank()) {
                SessionManager.markNotificationShown(currentUserId, "msg_$messageId")
            }
            if (apptDedupKey != null) {
                SessionManager.markNotificationShown(currentUserId, apptDedupKey)
            }
            if (numericNotifId != null && numericNotifId > SessionManager.getLastShownNotificationIdForUser(currentUserId)) {
                SessionManager.setLastShownNotificationIdForUser(currentUserId, numericNotifId)
            }
            if (!SessionManager.isNotificationWatermarkSeeded(currentUserId)) {
                SessionManager.setNotificationWatermarkSeeded(currentUserId, true)
            }
        }

        // 3. Handle Android 13+ notification permission denial gracefully without crashing
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val hasPermission = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!hasPermission) return
        }

        val channelId = when {
            type.contains("MEDICATION", ignoreCase = true) || targetScreen.equals("medication", ignoreCase = true) -> CHANNEL_ID_MEDICATION
            type.contains("APPOINTMENT", ignoreCase = true) || targetScreen.equals("appointments", ignoreCase = true) || targetScreen.equals("doctor_schedule", ignoreCase = true) -> CHANNEL_ID_APPOINTMENTS
            type.contains("MESSAGE", ignoreCase = true) || type.contains("REPORT_REVIEW", ignoreCase = true) ||
                targetScreen.contains("advice", ignoreCase = true) || targetScreen.contains("message", ignoreCase = true) ||
                targetScreen.equals("contact_doctor", ignoreCase = true) -> CHANNEL_ID_MESSAGES
            else -> CHANNEL_ID_HEADS_UP
        }

        val category = when (channelId) {
            CHANNEL_ID_MEDICATION -> NotificationCompat.CATEGORY_REMINDER
            CHANNEL_ID_APPOINTMENTS -> NotificationCompat.CATEGORY_EVENT
            else -> NotificationCompat.CATEGORY_MESSAGE
        }

        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra("extra_target_screen", targetScreen)
            putExtra("extra_notification_id", notificationId)
            putExtra("extra_role", targetRole ?: currentRole.name.lowercase())
            putExtra("extra_recipient_user_id", currentUserId)
            putExtra("extra_nav_nonce", System.nanoTime())
            if (!patientId.isNullOrBlank()) {
                putExtra("extra_patient_id", patientId)
                putExtra("patient_id", patientId)
            }
            if (!patientName.isNullOrBlank()) {
                putExtra("extra_patient_name", patientName)
                putExtra("patient_name", patientName)
            }
            if (!doctorId.isNullOrBlank()) {
                putExtra("extra_doctor_id", doctorId)
            }
            if (!doctorName.isNullOrBlank()) {
                putExtra("extra_doctor_name", doctorName)
            }
            if (!messageId.isNullOrBlank()) {
                putExtra("extra_message_id", messageId)
            }
            if (!appointmentId.isNullOrBlank()) {
                putExtra("extra_appointment_id", appointmentId)
                putExtra("appointment_id", appointmentId)
            }
            if (!appointmentDate.isNullOrBlank()) {
                putExtra("extra_appointment_date", appointmentDate)
                putExtra("appointment_date", appointmentDate)
            }
        }

        val requestCode = numericNotifId?.takeIf { it > 0 } ?: (dedupKey.hashCode() and 0x7FFFFFFF)
        val pendingIntent = PendingIntent.getActivity(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        val vibrationPattern = longArrayOf(0, 300, 200, 300)

        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_bell)
            .setContentTitle(title)
            .setContentText(subtitle)
            .setStyle(NotificationCompat.BigTextStyle().bigText(subtitle))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(category)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setSound(soundUri)
            .setVibrate(vibrationPattern)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .build()

        try {
            val notificationManager = NotificationManagerCompat.from(context)
            notificationManager.notify(requestCode, notification)
        } catch (_: SecurityException) {
        } catch (_: Exception) {}
    }

    /**
     * Evaluates incoming notifications for the authenticated user (Patient, Doctor, or Admin),
     * displaying real-time heads-up popups once per notification ID without duplicates.
     * Returns true if any new message/clinical notification was detected.
     */
    fun processIncomingNotifications(notifications: List<NotificationItem>): Boolean {
        val context = appContext ?: return false
        if (!SessionManager.isLoggedIn()) return false

        val role = SessionManager.getUserRole()
        if (role == UserRole.ADMIN) {
            postAdminAlertIfNeeded(notifications)
            return false
        }

        val currentUserId = SessionManager.getUserId()
        if (currentUserId <= 0) return false

        val scopedItems = notifications.filter { it.userId == null || it.userId == currentUserId }
        val maxIdAll = scopedItems.mapNotNull { it.id.toIntOrNull() }.maxOrNull() ?: 0

        synchronized(dedupLock) {
            if (!SessionManager.isNotificationWatermarkSeeded(currentUserId)) {
                if (maxIdAll > 0) {
                    SessionManager.setLastShownNotificationIdForUser(currentUserId, maxIdAll)
                }
                SessionManager.setNotificationWatermarkSeeded(currentUserId, true)
                return false
            }
        }

        val lastShownId = SessionManager.getLastShownNotificationIdForUser(currentUserId)
        val newUnread = scopedItems
            .filter { !it.isRead }
            .filter { item ->
                val numId = item.id.toIntOrNull() ?: 0
                numId > lastShownId && !SessionManager.hasNotificationBeenShown(currentUserId, "notif_$numId")
            }
            .sortedBy { it.id.toIntOrNull() ?: 0 }

        if (newUnread.isEmpty()) return false

        var hasNewMessage = false
        for (item in newUnread) {
            val isMessageNotification = item.targetScreen.equals("doctor_advice", ignoreCase = true) ||
                item.targetScreen.equals("contact_doctor", ignoreCase = true) ||
                item.safeType == com.example.SIMATS.data.model.NotificationType.REPORT_REVIEW ||
                item.title.contains("message", ignoreCase = true) ||
                item.title.contains("reply", ignoreCase = true) ||
                item.title.contains("advice", ignoreCase = true)

            if (isMessageNotification) {
                hasNewMessage = true
            }

            val resolvedScreen = when {
                !item.targetScreen.isNullOrBlank() -> item.targetScreen
                item.safeType == com.example.SIMATS.data.model.NotificationType.APPOINTMENT ->
                    if (role == UserRole.DOCTOR) "doctor_schedule" else "appointments"
                isMessageNotification ->
                    if (role == UserRole.DOCTOR) "doctor_advice" else "contact_doctor"
                item.safeType == com.example.SIMATS.data.model.NotificationType.WEEKLY_DISCOVERY ->
                    "baby_development"
                else -> if (role == UserRole.DOCTOR) "doctor_notifications" else "notifications"
            }

            val resolvedType = if (isMessageNotification) "MESSAGE" else item.safeType.name

            postHeadsUpNotification(
                context = context,
                title = item.title.ifBlank { "Momora AI" },
                subtitle = item.subtitle.ifBlank { item.detailText }.ifBlank { "New update received" },
                targetScreen = resolvedScreen,
                targetRole = role.name.lowercase(),
                notificationId = item.id,
                type = resolvedType,
                patientId = item.patientId,
                patientName = item.patientName,
                recipientUserId = currentUserId,
                doctorId = item.doctorId,
                doctorName = item.doctorName,
                messageId = item.messageId
            )
        }
        return hasNewMessage
    }

    fun postAdminAlertIfNeeded(notifications: List<NotificationItem>) {
        val context = appContext ?: return
        if (SessionManager.getUserRole() != UserRole.ADMIN) return
        if (!SessionManager.isAdminNotificationsEnabled()) return

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val permissionGranted = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!permissionGranted) return
        }

        val unreadItems = notifications.filter { !it.isRead }
        if (unreadItems.isEmpty()) return

        val lastShownId = SessionManager.getLastShownNotificationId()
        val candidateItems = unreadItems.filter { item ->
            val numId = item.id.toIntOrNull() ?: 0
            numId > lastShownId
        }

        if (candidateItems.isEmpty()) return

        val maxId = candidateItems.mapNotNull { it.id.toIntOrNull() }.maxOrNull() ?: return
        val newestItem = candidateItems.firstOrNull { (it.id.toIntOrNull() ?: 0) == maxId } ?: candidateItems.first()

        SessionManager.setLastShownNotificationId(maxId)

        val displayText = newestItem.title.ifBlank { newestItem.subtitle }.ifBlank { "New notification received" }

        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        val vibrationPattern = longArrayOf(0, 250, 150, 250)

        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_bell)
            .setContentTitle("Momora AI")
            .setContentText(displayText)
            .setStyle(NotificationCompat.BigTextStyle().bigText(displayText))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setSound(soundUri)
            .setVibrate(vibrationPattern)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .build()

        try {
            val notificationManager = NotificationManagerCompat.from(context)
            notificationManager.notify(NOTIFICATION_ID_ADMIN_ALERT, notification)
        } catch (_: SecurityException) {
            // Permission revoked
        } catch (_: Exception) {
            // Safe fallback
        }
    }

    fun openAppNotificationSettings(context: Context) {
        val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
            }
        } else {
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.fromParts("package", context.packageName, null)
            }
        }
        try {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
        } catch (_: Exception) {
            val fallbackIntent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.fromParts("package", context.packageName, null)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            try {
                context.startActivity(fallbackIntent)
            } catch (_: Exception) {}
        }
    }
}
