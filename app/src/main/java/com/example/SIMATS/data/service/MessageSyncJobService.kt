package com.example.SIMATS.data.service

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.util.Log
import com.example.SIMATS.data.local.LocalNotificationHelper
import com.example.SIMATS.data.local.RealtimeNotificationMonitor
import com.example.SIMATS.data.local.SessionManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class MessageSyncJobService : JobService() {

    private val jobScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    companion object {
        private const val TAG = "MessageSyncJobService"
        private const val JOB_ID = 4092

        fun scheduleNext(context: Context, delayMs: Long = 12_000L) {
            if (!SessionManager.isLoggedIn()) return
            val scheduler = context.getSystemService(Context.JOB_SCHEDULER_SERVICE) as? JobScheduler ?: return
            val component = ComponentName(context, MessageSyncJobService::class.java)
            val info = JobInfo.Builder(JOB_ID, component)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setMinimumLatency(delayMs)
                .setOverrideDeadline(delayMs + 10_000L)
                .setPersisted(false)
                .build()
            try {
                scheduler.schedule(info)
            } catch (e: Exception) {
                Log.w(TAG, "Failed to schedule background message sync job: ${e.message}")
            }
        }

        fun cancel(context: Context) {
            val scheduler = context.getSystemService(Context.JOB_SCHEDULER_SERVICE) as? JobScheduler ?: return
            try {
                scheduler.cancel(JOB_ID)
            } catch (_: Exception) {}
        }
    }

    override fun onStartJob(params: JobParameters?): Boolean {
        SessionManager.init(applicationContext)
        LocalNotificationHelper.init(applicationContext)

        if (!SessionManager.isLoggedIn()) {
            return false
        }

        jobScope.launch {
            try {
                RealtimeNotificationMonitor.syncOnce()
            } finally {
                if (SessionManager.isLoggedIn() && !RealtimeNotificationMonitor.isForeground) {
                    scheduleNext(applicationContext, 15_000L)
                }
                jobFinished(params, false)
            }
        }
        return true
    }

    override fun onStopJob(params: JobParameters?): Boolean {
        return SessionManager.isLoggedIn() && !RealtimeNotificationMonitor.isForeground
    }
}
