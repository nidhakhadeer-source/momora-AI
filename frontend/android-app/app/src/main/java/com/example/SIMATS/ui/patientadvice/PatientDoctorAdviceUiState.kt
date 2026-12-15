package com.example.SIMATS.ui.patientadvice

import android.net.Uri
import com.example.SIMATS.data.model.DoctorPatientConversationData
import com.example.SIMATS.data.model.DoctorPatientMessageItem
import com.example.SIMATS.data.model.PatientAdviceItem
import java.io.File

data class PatientDoctorAdviceUiState(
    val conversation: DoctorPatientConversationData? = null,
    val messages: List<DoctorPatientMessageItem> = emptyList(),
    val adviceList: List<PatientAdviceItem> = emptyList(),
    val hasAssignedDoctor: Boolean = true,
    val assignedDoctorName: String = "",
    val assignedDoctorSpecialty: String = "",
    val assignedDoctorClinic: String = "",
    val inputText: String = "",
    val selectedAttachmentUri: Uri? = null,
    val selectedAttachmentBytes: ByteArray? = null,
    val selectedAttachmentName: String? = null,
    val selectedAttachmentType: String? = null, // "pdf", "image", or "audio"
    val selectedAttachmentMime: String? = null,
    val selectedAttachmentSizeBytes: Long = 0L,
    val selectedAttachmentSizeFormatted: String = "",
    val isRecordingAudio: Boolean = false,
    val recordingDurationSeconds: Int = 0,
    val recordedAudioFile: File? = null,
    val recordedAudioDurationMs: Long = 0L,
    val isPlayingAudioPreview: Boolean = false,
    val playingMessageId: Int? = null,
    val isLoading: Boolean = false,
    val isSending: Boolean = false,
    val downloadingMessageId: Int? = null,
    val errorMessage: String? = null,
    val sendErrorMessage: String? = null
)
