package com.example.SIMATS.ui.patientadvice

import android.content.Context
import android.net.Uri
import com.example.SIMATS.data.model.DoctorPatientMessageItem

sealed interface PatientDoctorAdviceUiEvent {
    data object OnScreenOpened : PatientDoctorAdviceUiEvent
    data object OnRetryClicked : PatientDoctorAdviceUiEvent
    data object OnRefresh : PatientDoctorAdviceUiEvent
    data object OnBackClicked : PatientDoctorAdviceUiEvent
    data object OnNotificationClicked : PatientDoctorAdviceUiEvent
    data class OnNavTabSelected(val index: Int) : PatientDoctorAdviceUiEvent
    data class OnInputTextChanged(val text: String) : PatientDoctorAdviceUiEvent
    data class OnFilePicked(val uri: Uri, val context: Context) : PatientDoctorAdviceUiEvent
    data object OnRemoveAttachment : PatientDoctorAdviceUiEvent
    data object OnSendMessageClicked : PatientDoctorAdviceUiEvent
    data class OnOpenAttachment(val message: DoctorPatientMessageItem, val context: Context) : PatientDoctorAdviceUiEvent
    data class OnStartRecording(val context: Context) : PatientDoctorAdviceUiEvent
    data object OnStopRecording : PatientDoctorAdviceUiEvent
    data object OnCancelRecording : PatientDoctorAdviceUiEvent
    data object OnTogglePlayAudioPreview : PatientDoctorAdviceUiEvent
    data class OnTogglePlayMessageAudio(val message: DoctorPatientMessageItem, val context: Context) : PatientDoctorAdviceUiEvent
}
