package com.example.SIMATS.ui.doctoradvice

import com.example.SIMATS.data.model.DoctorAdviceData
import com.example.SIMATS.data.model.DoctorPatientConversationData
import com.example.SIMATS.data.model.DoctorPatientMessageItem

data class DoctorAdviceUiState(
    val adviceData: DoctorAdviceData? = null,
    val conversation: DoctorPatientConversationData? = null,
    val messages: List<DoctorPatientMessageItem> = emptyList(),
    val unreadCount: Int = 0,
    val downloadingMessageId: Int? = null,
    val patientName: String? = null,
    val subjectText: String = "",
    val adviceText: String = "",
    val isSaveCopyChecked: Boolean = true,
    val replyingToMessage: DoctorPatientMessageItem? = null,
    val selectedNavIndex: Int = 3, // Advice tab active (index 3)
    val isSymptomTimelineSheetOpen: Boolean = false,
    val isLoading: Boolean = false,
    val isSending: Boolean = false,
    val isSentSuccess: Boolean = false,
    val playingMessageId: Int? = null,
    val errorMessage: String? = null,
    val sendErrorMessage: String? = null
)
