package com.example.SIMATS.navigation

import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow

data class NotificationNavTarget(
    val screen: String,
    val patientId: String? = null,
    val patientName: String? = null,
    val doctorId: String? = null,
    val appointmentId: String? = null,
    val appointmentDate: String? = null,
    val notificationId: String? = null,
    val targetRole: String? = null,
    val recipientUserId: Int? = null,
    val nonce: Long = System.nanoTime()
)

object NotificationNavigationHolder {
    private val _pendingTarget = MutableSharedFlow<NotificationNavTarget>(replay = 1, extraBufferCapacity = 4)
    val pendingTarget: SharedFlow<NotificationNavTarget> = _pendingTarget.asSharedFlow()

    fun postTarget(target: NotificationNavTarget) {
        if (target.screen.isNotBlank()) {
            _pendingTarget.tryEmit(target)
        }
    }

    fun postTargetScreen(screen: String?) {
        if (!screen.isNullOrBlank()) {
            _pendingTarget.tryEmit(NotificationNavTarget(screen = screen))
        }
    }

    @OptIn(kotlinx.coroutines.ExperimentalCoroutinesApi::class)
    fun clear() {
        _pendingTarget.resetReplayCache()
    }
}
