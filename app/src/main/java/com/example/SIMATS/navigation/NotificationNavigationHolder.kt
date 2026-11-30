package com.example.SIMATS.navigation

import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow

object NotificationNavigationHolder {
    private val _pendingRoute = MutableSharedFlow<String>(replay = 1, extraBufferCapacity = 2)
    val pendingRoute: SharedFlow<String> = _pendingRoute.asSharedFlow()

    fun postTargetScreen(screen: String?) {
        if (!screen.isNullOrBlank()) {
            _pendingRoute.tryEmit(screen)
        }
    }

    @OptIn(kotlinx.coroutines.ExperimentalCoroutinesApi::class)
    fun clear() {
        _pendingRoute.resetReplayCache()
    }
}
