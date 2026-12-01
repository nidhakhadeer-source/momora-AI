package com.example.SIMATS.data.local

import android.app.Activity
import android.app.Application
import android.content.Context
import android.os.Bundle
import android.util.Log
import com.example.SIMATS.data.remote.RetrofitClient
import com.example.SIMATS.data.repository.NotificationStateManager
import com.example.SIMATS.data.service.MessageSyncJobService
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

object RealtimeNotificationMonitor {
    private const val TAG = "RealtimeNotifMonitor"
    private const val FOREGROUND_POLL_MS = 3500L
    private const val BACKGROUND_POLL_MS = 6000L

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val syncMutex = Mutex()

    @Volatile
    private var appContext: Context? = null

    @Volatile
    private var pollingJob: Job? = null

    @Volatile
    private var activeActivities = 0

    @Volatile
    var isForeground: Boolean = false
        private set

    private val _conversationRefreshSignal = MutableSharedFlow<Long>(extraBufferCapacity = 4)
    val conversationRefreshSignal: SharedFlow<Long> = _conversationRefreshSignal.asSharedFlow()

    fun init(application: Application) {
        if (appContext != null) return
        appContext = application.applicationContext

        application.registerActivityLifecycleCallbacks(object : Application.ActivityLifecycleCallbacks {
            override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {}
            override fun onActivityStarted(activity: Activity) {
                activeActivities++
                val becameForeground = !isForeground
                isForeground = true
                if (becameForeground && SessionManager.isLoggedIn()) {
                    MessageSyncJobService.cancel(application.applicationContext)
                    ensurePollingRunning()
                    triggerImmediateCheck()
                }
            }

            override fun onActivityResumed(activity: Activity) {
                if (SessionManager.isLoggedIn()) {
                    ensurePollingRunning()
                }
            }

            override fun onActivityPaused(activity: Activity) {}
            override fun onActivityStopped(activity: Activity) {
                activeActivities = (activeActivities - 1).coerceAtLeast(0)
                if (activeActivities == 0) {
                    isForeground = false
                    if (SessionManager.isLoggedIn()) {
                        MessageSyncJobService.scheduleNext(application.applicationContext)
                    }
                }
            }

            override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
            override fun onActivityDestroyed(activity: Activity) {}
        })

        if (SessionManager.isLoggedIn()) {
            ensurePollingRunning()
        }
    }

    fun onSessionChanged() {
        val ctx = appContext ?: return
        if (SessionManager.isLoggedIn()) {
            ensurePollingRunning()
            triggerImmediateCheck()
            if (!isForeground) {
                MessageSyncJobService.scheduleNext(ctx)
            }
        } else {
            stop()
        }
    }

    fun stop() {
        pollingJob?.cancel()
        pollingJob = null
        appContext?.let { MessageSyncJobService.cancel(it) }
    }

    fun notifyConversationRefresh() {
        _conversationRefreshSignal.tryEmit(System.currentTimeMillis())
    }

    fun triggerImmediateCheck() {
        if (!SessionManager.isLoggedIn()) return
        scope.launch {
            syncOnce()
        }
    }

    private fun ensurePollingRunning() {
        if (pollingJob?.isActive == true) return
        pollingJob = scope.launch {
            while (isActive && SessionManager.isLoggedIn()) {
                syncOnce()
                delay(if (isForeground) FOREGROUND_POLL_MS else BACKGROUND_POLL_MS)
            }
        }
    }

    suspend fun syncOnce() {
        if (!SessionManager.isLoggedIn()) return
        val userId = SessionManager.getUserId()
        if (userId <= 0) return

        syncMutex.withLock {
            try {
                val response = RetrofitClient.apiService.getNotifications(userId)
                if (response.success && response.data != null) {
                    val items = response.data
                    val unreadCount = items.count { !it.isRead }
                    NotificationStateManager.setUnreadCount(unreadCount)

                    val hasNewMessage = LocalNotificationHelper.processIncomingNotifications(items)
                    if (hasNewMessage) {
                        notifyConversationRefresh()
                    }
                }
            } catch (e: Exception) {
                Log.d(TAG, "Notification sync tick skipped: ${e.message}")
            }
        }
    }
}
