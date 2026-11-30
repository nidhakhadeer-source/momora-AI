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
        patientName: String? = null
    ) {
        createNotificationChannel(context)

        // Security check: if user is logged in, ensure role matches
        if (SessionManager.isLoggedIn()) {
            val currentRole = SessionManager.getUserRole()
            if (!targetRole.isNullOrBlank()) {
                val matches = when (currentRole) {
                    UserRole.PATIENT -> targetRole.equals("patient", ignoreCase = true)
                    UserRole.DOCTOR -> targetRole.equals("doctor", ignoreCase = true)
                    UserRole.ADMIN -> targetRole.equals("admin", ignoreCase = true)
                }
                if (!matches) return
            }
        }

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
            type.contains("MESSAGE", ignoreCase = true) || type.contains("REPORT_REVIEW", ignoreCase = true) || targetScreen.contains("advice", ignoreCase = true) || targetScreen.contains("message", ignoreCase = true) -> CHANNEL_ID_MESSAGES
            else -> CHANNEL_ID_HEADS_UP
        }

        val category = when (channelId) {
            CHANNEL_ID_MEDICATION -> NotificationCompat.CATEGORY_REMINDER
            CHANNEL_ID_APPOINTMENTS -> NotificationCompat.CATEGORY_EVENT
            CHANNEL_ID_MESSAGES -> NotificationCompat.CATEGORY_MESSAGE
            else -> NotificationCompat.CATEGORY_MESSAGE
        }

        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("extra_target_screen", targetScreen)
            putExtra("extra_notification_id", notificationId)
            putExtra("extra_role", targetRole)
            if (!patientId.isNullOrBlank()) {
                putExtra("extra_patient_id", patientId)
                putExtra("patient_id", patientId)
            }
            if (!patientName.isNullOrBlank()) {
                putExtra("extra_patient_name", patientName)
                putExtra("patient_name", patientName)
            }
        }

        val requestCode = (notificationId.hashCode() and 0x7FFFFFFF)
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
