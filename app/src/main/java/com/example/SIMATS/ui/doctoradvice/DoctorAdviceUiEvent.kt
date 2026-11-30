package com.example.SIMATS.ui.doctoradvice

import android.content.Context
import com.example.SIMATS.data.model.DoctorPatientMessageItem

sealed interface DoctorAdviceUiEvent {
    data class OnSubjectChanged(val subject: String) : DoctorAdviceUiEvent
    data class OnAdviceTextChanged(val text: String) : DoctorAdviceUiEvent
    data class OnSaveCopyToggled(val isChecked: Boolean) : DoctorAdviceUiEvent
    data class OnNavTabSelected(val index: Int) : DoctorAdviceUiEvent
    data object OnQuoteCardClicked : DoctorAdviceUiEvent
    data object OnDismissSymptomTimeline : DoctorAdviceUiEvent
    data object OnSendAdviceClicked : DoctorAdviceUiEvent
    data object OnRetryClicked : DoctorAdviceUiEvent
    data object OnBackClicked : DoctorAdviceUiEvent
    data object OnNotificationClicked : DoctorAdviceUiEvent
    data class OnOpenAttachment(val message: DoctorPatientMessageItem, val context: Context) : DoctorAdviceUiEvent
    data class OnTogglePlayMessageAudio(val message: DoctorPatientMessageItem, val context: Context) : DoctorAdviceUiEvent
    data class OnReplyToMessageClicked(val message: DoctorPatientMessageItem) : DoctorAdviceUiEvent
    data object OnDismissReplyToMessage : DoctorAdviceUiEvent
}
