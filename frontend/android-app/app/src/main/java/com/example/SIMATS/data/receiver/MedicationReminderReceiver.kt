package com.example.SIMATS.data.receiver

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.RingtoneManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.example.SIMATS.MainActivity
import com.example.SIMATS.R
import com.example.SIMATS.data.local.MedicationNotificationScheduler
import com.example.SIMATS.data.local.SessionManager

class MedicationReminderReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        SessionManager.init(context)
        MedicationNotificationScheduler.init(context)

        val action = intent.action ?: return

        // 1. Restore/recompute alarms after reboot, app update, time/timezone shift, or exact alarm permission change
        if (
            action == Intent.ACTION_BOOT_COMPLETED ||
            action == "android.intent.action.QUICKBOOT_POWERON" ||
            action == Intent.ACTION_MY_PACKAGE_REPLACED ||
            action == Intent.ACTION_TIME_CHANGED ||
            action == Intent.ACTION_TIMEZONE_CHANGED ||
            action == AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED
        ) {
            MedicationNotificationScheduler.rescheduleCached(context)
            return
        }

        // 2. Handle firing of a scheduled medication alarm
        if (action == MedicationNotificationScheduler.ACTION_MEDICATION_REMINDER) {
            if (!SessionManager.getReminderMedication()) {
                return
            }

            val medId = intent.getIntExtra(MedicationNotificationScheduler.EXTRA_MEDICATION_ID, 0)
            val medName = intent.getStringExtra(MedicationNotificationScheduler.EXTRA_MEDICATION_NAME) ?: "Prescribed Medication"
            val dosageAndTime = intent.getStringExtra(MedicationNotificationScheduler.EXTRA_DOSAGE_AND_TIME) ?: "Take as scheduled"
            val doctorNote = intent.getStringExtra(MedicationNotificationScheduler.EXTRA_DOCTOR_NOTE)
            val reminderTime = intent.getStringExtra(MedicationNotificationScheduler.EXTRA_REMINDER_TIME) ?: "Scheduled time"
            val notifKey = if (medId > 0) medId * 100 else (reminderTime + medName).hashCode()

            if (!MedicationNotificationScheduler.isNotificationPermissionGranted(context)) {
                return
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra("extra_target_screen", "medication")
                putExtra("KEY_NAV_TAB", 3)
            }
            val pendingIntent = PendingIntent.getActivity(
                context,
                notifKey,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            val vibrationPattern = longArrayOf(0, 300, 200, 300)

            val title = "Medication Reminder · Momora AI"
            val shortText = "Time to take $medName ($reminderTime)"
            val detailedText = buildString {
                append("Time to take $medName ($reminderTime)\n")
                append("Prescribed dosage: $dosageAndTime\n")
                if (!doctorNote.isNullOrBlank()) {
                    append(doctorNote)
                } else {
                    append("Take as prescribed by your healthcare provider.")
                }
            }

            val notification = NotificationCompat.Builder(
                context,
                MedicationNotificationScheduler.CHANNEL_ID_MEDICATION
            )
                .setSmallIcon(R.drawable.ic_bell)
                .setContentTitle(title)
                .setContentText(shortText)
                .setStyle(NotificationCompat.BigTextStyle().bigText(detailedText))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setSound(soundUri)
                .setVibrate(vibrationPattern)
                .setContentIntent(pendingIntent)
                .setAutoCancel(true)
                .build()

            try {
                val notificationManager = NotificationManagerCompat.from(context)
                notificationManager.notify(notifKey, notification)
            } catch (_: SecurityException) {
                // Permission revoked
            } catch (_: Exception) {
                // Fallback
            }

            // Reschedule repeating alarm for next day
            if (medId > 0) {
                MedicationNotificationScheduler.scheduleNextDay(
                    context = context,
                    medicationId = medId,
                    name = medName,
                    dosageAndTime = dosageAndTime,
                    doctorNote = doctorNote,
                    reminderTimeStr = reminderTime
                )
            }
        }
    }
}
