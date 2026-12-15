package com.example.SIMATS

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import com.example.SIMATS.data.local.SessionManager
import com.example.SIMATS.data.service.MomoraFirebaseMessagingService
import com.example.SIMATS.navigation.AppNavHost
import com.example.SIMATS.navigation.NotificationNavTarget
import com.example.SIMATS.navigation.NotificationNavigationHolder
import com.example.SIMATS.ui.theme.MomoraAITheme
import com.example.SIMATS.ui.theme.ThemeManager

class MainActivity : ComponentActivity() {

    private val requestNotificationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { _ ->
            // Notification permission result handled
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        SessionManager.init(this)
        ThemeManager.init(this)
        checkNotificationPermission()
        handleNotificationIntent(intent)
        enableEdgeToEdge()
        setContent {
            val isDark = ThemeManager.isDarkTheme()
            MomoraAITheme(darkTheme = isDark) {
                AppNavHost()
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleNotificationIntent(intent)
    }

    private fun checkNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                requestNotificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    private fun handleNotificationIntent(intent: Intent?) {
        if (intent == null) return
        val targetScreen = intent.getStringExtra(MomoraFirebaseMessagingService.EXTRA_TARGET_SCREEN)
            ?: intent.getStringExtra("extra_target_screen")
            ?: intent.getStringExtra("screen")
        val patientId = intent.getStringExtra("extra_patient_id")
            ?: intent.getStringExtra("patient_id")
        val patientName = intent.getStringExtra("extra_patient_name")
            ?: intent.getStringExtra("patient_name")
        val doctorId = intent.getStringExtra("extra_doctor_id")
            ?: intent.getStringExtra("doctor_id")
        val appointmentId = intent.getStringExtra("extra_appointment_id")
            ?: intent.getStringExtra("appointment_id")
        val appointmentDate = intent.getStringExtra("extra_appointment_date")
            ?: intent.getStringExtra("appointment_date")
        val notificationId = intent.getStringExtra(MomoraFirebaseMessagingService.EXTRA_NOTIFICATION_ID)
            ?: intent.getStringExtra("extra_notification_id")
            ?: intent.getStringExtra("notification_id")
        val targetRole = intent.getStringExtra(MomoraFirebaseMessagingService.EXTRA_ROLE)
            ?: intent.getStringExtra("extra_role")
            ?: intent.getStringExtra("role")
        val recipientUserId = if (intent.hasExtra("extra_recipient_user_id")) {
            intent.getIntExtra("extra_recipient_user_id", -1).takeIf { it > 0 }
        } else {
            intent.getStringExtra("recipient_user_id")?.toIntOrNull()?.takeIf { it > 0 }
        }

        if (!patientId.isNullOrBlank()) {
            com.example.SIMATS.navigation.SelectedPatientHolder.selectedPatientId = patientId
            com.example.SIMATS.navigation.SelectedPatientHolder.selectedPatientName = patientName
        }

        if (!targetScreen.isNullOrBlank()) {
            NotificationNavigationHolder.postTarget(
                NotificationNavTarget(
                    screen = targetScreen,
                    patientId = patientId,
                    patientName = patientName,
                    doctorId = doctorId,
                    appointmentId = appointmentId,
                    appointmentDate = appointmentDate,
                    notificationId = notificationId,
                    targetRole = targetRole,
                    recipientUserId = recipientUserId
                )
            )
            intent.removeExtra(MomoraFirebaseMessagingService.EXTRA_TARGET_SCREEN)
            intent.removeExtra("extra_target_screen")
            intent.removeExtra("screen")
            intent.removeExtra("extra_appointment_id")
            intent.removeExtra("appointment_id")
            intent.removeExtra("extra_appointment_date")
            intent.removeExtra("appointment_date")
        }
    }
}
