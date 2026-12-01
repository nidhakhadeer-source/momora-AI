package com.example.SIMATS.data.service

import android.app.ActivityManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.example.SIMATS.MainActivity
import com.example.SIMATS.R
import com.example.SIMATS.data.local.FcmTokenManager
import com.example.SIMATS.data.local.LocalNotificationHelper
import com.example.SIMATS.data.local.RealtimeNotificationMonitor
import com.example.SIMATS.data.local.SessionManager
import com.example.SIMATS.data.model.UserRole
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class MomoraFirebaseMessagingService : FirebaseMessagingService() {

    companion object {
        private const val TAG = "MomoraFCMService"
        const val EXTRA_TARGET_SCREEN = "extra_target_screen"
        const val EXTRA_NOTIFICATION_ID = "extra_notification_id"
        const val EXTRA_ROLE = "extra_role"
    }

    override fun onNewToken(token: String) {
        super.onNewToken(token)
        Log.d(TAG, "New FCM Token received: $token")
        FcmTokenManager.saveToken(token)

        if (SessionManager.isLoggedIn()) {
            FcmTokenManager.registerTokenWithBackend(token)
        }
    }

    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        super.onMessageReceived(remoteMessage)
        Log.d(TAG, "FCM Message received from: ${remoteMessage.from}")

        // 1. Extract payload data
        val data = remoteMessage.data
        val notification = remoteMessage.notification

        val title = notification?.title ?: data["title"] ?: "Momora AI"
        val subtitle = notification?.body ?: data["subtitle"] ?: data["body"] ?: ""
        val targetRole = (data["recipient_role"] ?: data["role"])?.lowercase()?.trim()
        val targetScreen = data["screen"] ?: "notifications"
        val notificationIdStr = data["notification_id"] ?: System.currentTimeMillis().toString()
        val type = data["type"] ?: ""
        val patientId = data["patient_id"] ?: data["extra_patient_id"]
        val patientName = data["patient_name"] ?: data["extra_patient_name"]
        val doctorId = data["doctor_id"]
        val doctorName = data["doctor_name"]
        val messageId = data["message_id"]
        val appointmentId = data["appointment_id"] ?: data["extra_appointment_id"]
        val appointmentDate = data["appointment_date"] ?: data["extra_appointment_date"]
        val appointmentEvent = data["appointment_event"]
        val recipientUserId = data["recipient_user_id"]?.toIntOrNull()
        val senderId = data["sender_id"]?.toIntOrNull()

        // 2. Security checks: Never notify logged-out user, wrong account, wrong role, or message sender
        if (!SessionManager.isLoggedIn()) {
            Log.d(TAG, "Notification ignored because user is not currently authenticated")
            return
        }
        val currentUserId = SessionManager.getUserId()
        val currentRole = SessionManager.getUserRole()
        if (recipientUserId != null && recipientUserId > 0 && recipientUserId != currentUserId) {
            Log.w(TAG, "Notification intended for user '$recipientUserId' ignored because current user is '$currentUserId'")
            return
        }
        if (senderId != null && senderId > 0 && senderId == currentUserId) {
            Log.d(TAG, "Self-notification ignored for sender '$senderId'")
            return
        }
        if (!targetRole.isNullOrBlank()) {
            val matchesCurrentRole = when (currentRole) {
                UserRole.PATIENT -> targetRole == "patient"
                UserRole.DOCTOR -> targetRole == "doctor"
                UserRole.ADMIN -> targetRole == "admin"
            }
            if (!matchesCurrentRole) {
                Log.w(TAG, "Notification intended for role '$targetRole' ignored because logged in as '$currentRole'")
                return
            }
        }

        // 3. Display heads-up banner via high-importance channel with deduplication across all app states
        LocalNotificationHelper.postHeadsUpNotification(
            context = applicationContext,
            title = title,
            subtitle = subtitle,
            targetScreen = targetScreen,
            targetRole = targetRole,
            notificationId = notificationIdStr,
            type = type,
            patientId = patientId,
            patientName = patientName,
            recipientUserId = recipientUserId,
            senderId = senderId,
            doctorId = doctorId,
            doctorName = doctorName,
            messageId = messageId,
            appointmentId = appointmentId,
            appointmentDate = appointmentDate,
            appointmentEvent = appointmentEvent
        )
        RealtimeNotificationMonitor.notifyConversationRefresh()
    }

    private fun showHeadsUpNotification(
        title: String,
        subtitle: String,
        targetScreen: String,
        targetRole: String?,
        notificationId: String
    ) {
        val context = applicationContext
        LocalNotificationHelper.createNotificationChannel(context)

        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(EXTRA_TARGET_SCREEN, targetScreen)
            putExtra(EXTRA_NOTIFICATION_ID, notificationId)
            putExtra(EXTRA_ROLE, targetRole)
        }

        val requestCode = notificationId.hashCode()
        val pendingIntent = PendingIntent.getActivity(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        val vibrationPattern = longArrayOf(0, 250, 150, 250)

        val builder = NotificationCompat.Builder(context, LocalNotificationHelper.CHANNEL_ID_HEADS_UP)
            .setSmallIcon(R.drawable.ic_bell)
            .setContentTitle(title)
            .setContentText(subtitle)
            .setStyle(NotificationCompat.BigTextStyle().bigText(subtitle))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setSound(soundUri)
            .setVibrate(vibrationPattern)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)

        val notifManager = NotificationManagerCompat.from(context)
        try {
            notifManager.notify(requestCode, builder.build())
        } catch (e: SecurityException) {
            Log.e(TAG, "Missing notification permission to post notification: ${e.message}")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to display notification banner: ${e.message}")
        }
    }

    private fun isAppInForeground(): Boolean {
        val am = getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager ?: return false
        val processes = am.runningAppProcesses ?: return false
        val pkg = packageName
        for (proc in processes) {
            if (proc.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND &&
                proc.processName == pkg
            ) {
                return true
            }
        }
        return false
    }
}
