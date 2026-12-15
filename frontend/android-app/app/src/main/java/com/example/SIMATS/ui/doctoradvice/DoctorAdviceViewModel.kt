package com.example.SIMATS.ui.doctoradvice

import android.content.Context
import android.widget.Toast
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.SIMATS.data.local.RealtimeNotificationMonitor
import com.example.SIMATS.data.model.DoctorPatientMessageItem
import com.example.SIMATS.data.repository.DoctorAdviceRepository
import com.example.SIMATS.data.repository.DoctorAdviceRepositoryImpl
import com.example.SIMATS.navigation.SelectedPatientHolder
import com.example.SIMATS.ui.medicalreports.ReportFileHelper
import com.example.SIMATS.ui.patientadvice.AudioPlayer
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.io.File

class DoctorAdviceViewModel(
    private val repository: DoctorAdviceRepository = DoctorAdviceRepositoryImpl(),
    patientId: String? = SelectedPatientHolder.selectedPatientId,
    patientName: String? = SelectedPatientHolder.selectedPatientName
) : ViewModel() {

    private val _uiState = MutableStateFlow(
        DoctorAdviceUiState(patientName = patientName ?: SelectedPatientHolder.selectedPatientName)
    )
    val uiState: StateFlow<DoctorAdviceUiState> = _uiState.asStateFlow()

    private var currentPatientId: String? = patientId ?: SelectedPatientHolder.selectedPatientId
    private val audioPlayer: AudioPlayer = AudioPlayer()

    init {
        val id = currentPatientId
        if (!id.isNullOrBlank()) {
            loadData(id)
        } else {
            loadInboxDefaultPatient()
        }
        viewModelScope.launch {
            RealtimeNotificationMonitor.conversationRefreshSignal.collect {
                refreshConversationOnly()
            }
        }
    }

    private fun loadInboxDefaultPatient() {
        _uiState.value = _uiState.value.copy(isLoading = true)
        viewModelScope.launch {
            repository.getDoctorInbox().collect { result ->
                result.fold(
                    onSuccess = { inbox ->
                        val target = inbox.conversations.firstOrNull { it.patientId > 0 }
                        val resolvedId = target?.patientId?.toString() ?: "5"
                        val resolvedName = target?.patientName ?: "Maya Patel"
                        currentPatientId = resolvedId
                        SelectedPatientHolder.selectedPatientId = resolvedId
                        SelectedPatientHolder.selectedPatientName = resolvedName
                        _uiState.value = _uiState.value.copy(patientName = resolvedName)
                        loadData(resolvedId)
                    },
                    onFailure = {
                        val fallbackId = "5"
                        currentPatientId = fallbackId
                        SelectedPatientHolder.selectedPatientId = fallbackId
                        loadData(fallbackId)
                    }
                )
            }
        }
    }

    fun onEvent(event: DoctorAdviceUiEvent) {
        when (event) {
            is DoctorAdviceUiEvent.OnSubjectChanged -> {
                _uiState.value = _uiState.value.copy(subjectText = event.subject)
            }
            is DoctorAdviceUiEvent.OnAdviceTextChanged -> {
                _uiState.value = _uiState.value.copy(adviceText = event.text)
            }
            is DoctorAdviceUiEvent.OnSaveCopyToggled -> {
                _uiState.value = _uiState.value.copy(isSaveCopyChecked = event.isChecked)
            }
            is DoctorAdviceUiEvent.OnNavTabSelected -> {
                _uiState.value = _uiState.value.copy(selectedNavIndex = event.index)
            }
            DoctorAdviceUiEvent.OnQuoteCardClicked -> {
                _uiState.value = _uiState.value.copy(isSymptomTimelineSheetOpen = true)
            }
            DoctorAdviceUiEvent.OnDismissSymptomTimeline -> {
                _uiState.value = _uiState.value.copy(isSymptomTimelineSheetOpen = false)
            }
            DoctorAdviceUiEvent.OnSendAdviceClicked -> {
                sendAdvice()
            }
            is DoctorAdviceUiEvent.OnReplyToMessageClicked -> {
                val msg = event.message
                val subjectVal = if (!msg.subject.isNullOrBlank()) {
                    if (msg.subject.startsWith("Re:", ignoreCase = true)) msg.subject else "Re: ${msg.subject}"
                } else {
                    ""
                }
                _uiState.value = _uiState.value.copy(
                    replyingToMessage = msg,
                    subjectText = subjectVal,
                    adviceText = "",
                    sendErrorMessage = null
                )
            }
            DoctorAdviceUiEvent.OnDismissReplyToMessage -> {
                _uiState.value = _uiState.value.copy(
                    replyingToMessage = null,
                    subjectText = "",
                    sendErrorMessage = null
                )
            }
            is DoctorAdviceUiEvent.OnOpenAttachment -> {
                openAttachment(event.message, event.context)
            }
            is DoctorAdviceUiEvent.OnTogglePlayMessageAudio -> {
                togglePlayMessageAudio(event.message, event.context)
            }
            DoctorAdviceUiEvent.OnRetryClicked -> {
                val id = currentPatientId ?: SelectedPatientHolder.selectedPatientId
                if (!id.isNullOrBlank()) {
                    currentPatientId = id
                    loadData(id)
                } else {
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        errorMessage = "No patient selected"
                    )
                }
            }
            DoctorAdviceUiEvent.OnBackClicked -> {}
            DoctorAdviceUiEvent.OnNotificationClicked -> {}
        }
    }

    fun setPatientId(id: String, name: String? = null) {
        val resolvedName = name ?: SelectedPatientHolder.selectedPatientName
        if (id.isNotBlank() && (id != currentPatientId || _uiState.value.adviceData == null)) {
            currentPatientId = id
            SelectedPatientHolder.selectedPatientId = id
            if (!resolvedName.isNullOrBlank()) {
                SelectedPatientHolder.selectedPatientName = resolvedName
            }
            _uiState.value = _uiState.value.copy(patientName = resolvedName ?: _uiState.value.patientName)
            loadData(id)
        }
    }

    fun refreshConversationOnly() {
        val patIdInt = (currentPatientId ?: SelectedPatientHolder.selectedPatientId)?.toIntOrNull() ?: return
        viewModelScope.launch {
            repository.getConversation(patIdInt).collect { result ->
                result.onSuccess { conv ->
                    _uiState.value = _uiState.value.copy(
                        conversation = conv,
                        messages = conv.messages,
                        patientName = conv.patientName.ifBlank { _uiState.value.patientName }
                    )
                }
            }
        }
    }

    private fun loadData(id: String) {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        val patIdInt = id.toIntOrNull() ?: 5

        // Load Advice Screen Metadata
        viewModelScope.launch {
            repository.getAdviceData(id).collect { result ->
                result.fold(
                    onSuccess = { data ->
                        if (data.patientName.isNotBlank()) {
                            SelectedPatientHolder.selectedPatientName = data.patientName
                        }
                        _uiState.value = _uiState.value.copy(
                            adviceData = data,
                            patientName = data.patientName.ifBlank { _uiState.value.patientName },
                            subjectText = "",
                            adviceText = "",
                            replyingToMessage = null,
                            isLoading = false,
                            errorMessage = null
                        )
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            isLoading = false,
                            errorMessage = err.message ?: "Failed to load doctor advice data"
                        )
                    }
                )
            }
        }

        // Load Two-Way Conversation & Chronological Messages
        viewModelScope.launch {
            repository.getConversation(patIdInt).collect { result ->
                result.onSuccess { conv ->
                    _uiState.value = _uiState.value.copy(
                        conversation = conv,
                        messages = conv.messages
                    )
                }
            }
        }
    }

    private fun sendAdvice() {
        val targetPatientId = currentPatientId ?: SelectedPatientHolder.selectedPatientId
        if (targetPatientId.isNullOrBlank()) {
            _uiState.value = _uiState.value.copy(errorMessage = "Cannot send advice: no patient selected")
            return
        }

        val text = _uiState.value.adviceText.trim()
        val subject = _uiState.value.subjectText.trim()
        val replyingTo = _uiState.value.replyingToMessage

        if (text.isBlank()) {
            _uiState.value = _uiState.value.copy(sendErrorMessage = "Please write your reply or advice")
            return
        }

        val patIdInt = targetPatientId.toIntOrNull() ?: 5
        _uiState.value = _uiState.value.copy(isSending = true, sendErrorMessage = null)

        viewModelScope.launch {
            repository.sendDoctorReply(
                patientId = patIdInt,
                messageText = text,
                subject = subject.ifBlank { null },
                replyToId = replyingTo?.id,
                replyToText = replyingTo?.messageText,
                replyToSender = replyingTo?.senderName,
                saveCopy = _uiState.value.isSaveCopyChecked
            ).collect { result ->
                result.fold(
                    onSuccess = { newMsg ->
                        val updated = _uiState.value.messages + newMsg
                        _uiState.value = _uiState.value.copy(
                            messages = updated,
                            adviceText = "",
                            subjectText = "",
                            replyingToMessage = null,
                            isSending = false,
                            isSentSuccess = true,
                            sendErrorMessage = null
                        )
                    },
                    onFailure = { err ->
                        // Fallback to legacy advice endpoint
                        fallbackLegacySend(subject, text, targetPatientId, err.message)
                    }
                )
            }
        }
    }

    private fun fallbackLegacySend(subject: String, adviceText: String, targetPatientId: String, prevError: String?) {
        viewModelScope.launch {
            repository.sendAdvice(
                subject.ifBlank { "Clinical Advice" },
                adviceText,
                _uiState.value.isSaveCopyChecked,
                targetPatientId
            ).collect { result ->
                result.fold(
                    onSuccess = {
                        _uiState.value = _uiState.value.copy(
                            adviceText = "",
                            subjectText = "",
                            replyingToMessage = null,
                            isSending = false,
                            isSentSuccess = true,
                            sendErrorMessage = null
                        )
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            isSending = false,
                            sendErrorMessage = err.message ?: (prevError ?: "Failed to send advice")
                        )
                    }
                )
            }
        }
    }

    private fun openAttachment(message: DoctorPatientMessageItem, context: Context) {
        val fileName = message.attachmentName ?: "report_${message.id}.${if (message.attachmentType == "pdf") "pdf" else "jpg"}"
        val targetDir = File(context.cacheDir, "doctor_attachments").apply { mkdirs() }
        val targetFile = File(targetDir, "${message.id}_$fileName")
        val mime = ReportFileHelper.resolveMimeType(fileName, message.attachmentType, null)

        if (targetFile.exists() && targetFile.length() > 0) {
            ReportFileHelper.openFile(context, targetFile, mime)
            return
        }

        _uiState.value = _uiState.value.copy(downloadingMessageId = message.id)

        viewModelScope.launch {
            repository.downloadAttachment(message.id, targetFile).collect { result ->
                _uiState.value = _uiState.value.copy(downloadingMessageId = null)
                result.fold(
                    onSuccess = { file ->
                        ReportFileHelper.openFile(context, file, mime)
                    },
                    onFailure = { err ->
                        Toast.makeText(context, "Could not open document: ${err.message}", Toast.LENGTH_LONG).show()
                    }
                )
            }
        }
    }

    private fun togglePlayMessageAudio(message: DoctorPatientMessageItem, context: Context) {
        if (_uiState.value.playingMessageId == message.id && audioPlayer.isPlaying) {
            audioPlayer.stop()
            _uiState.value = _uiState.value.copy(playingMessageId = null)
            return
        }

        val fileName = message.attachmentName ?: "voice_${message.id}.m4a"
        val targetDir = File(context.cacheDir, "doctor_attachments").apply { mkdirs() }
        val targetFile = File(targetDir, "${message.id}_$fileName")

        if (targetFile.exists() && targetFile.length() > 0) {
            _uiState.value = _uiState.value.copy(playingMessageId = message.id)
            audioPlayer.play(
                uriOrPath = targetFile.absolutePath,
                onCompletion = {
                    _uiState.value = _uiState.value.copy(playingMessageId = null)
                },
                onError = {
                    _uiState.value = _uiState.value.copy(playingMessageId = null)
                }
            )
            return
        }

        _uiState.value = _uiState.value.copy(downloadingMessageId = message.id)
        viewModelScope.launch {
            repository.downloadAttachment(message.id, targetFile).collect { result ->
                _uiState.value = _uiState.value.copy(downloadingMessageId = null)
                result.fold(
                    onSuccess = { file ->
                        _uiState.value = _uiState.value.copy(playingMessageId = message.id)
                        audioPlayer.play(
                            uriOrPath = file.absolutePath,
                            onCompletion = {
                                _uiState.value = _uiState.value.copy(playingMessageId = null)
                            },
                            onError = {
                                _uiState.value = _uiState.value.copy(playingMessageId = null)
                            }
                        )
                    },
                    onFailure = { err ->
                        Toast.makeText(context, "Could not load audio: ${err.message}", Toast.LENGTH_SHORT).show()
                    }
                )
            }
        }
    }

    override fun onCleared() {
        super.onCleared()
        audioPlayer.release()
    }

    class Factory(
        private val repository: DoctorAdviceRepository = DoctorAdviceRepositoryImpl(),
        private val patientId: String? = null
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return DoctorAdviceViewModel(repository, patientId) as T
        }
    }
}
