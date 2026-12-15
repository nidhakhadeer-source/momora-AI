package com.example.SIMATS.ui.patientadvice

import android.content.Context
import android.net.Uri
import android.util.Log
import android.widget.Toast
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.SIMATS.data.local.RealtimeNotificationMonitor
import com.example.SIMATS.data.model.DoctorPatientMessageItem
import com.example.SIMATS.data.repository.PatientAdviceRepository
import com.example.SIMATS.data.repository.PatientAdviceRepositoryImpl
import com.example.SIMATS.ui.medicalreports.ReportFileHelper
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.io.File
import java.util.Locale

class PatientDoctorAdviceViewModel(
    private val repository: PatientAdviceRepository = PatientAdviceRepositoryImpl()
) : ViewModel() {

    private val _uiState = MutableStateFlow(PatientDoctorAdviceUiState(isLoading = true))
    val uiState: StateFlow<PatientDoctorAdviceUiState> = _uiState.asStateFlow()

    private var audioRecorder: AudioRecorder? = null
    private val audioPlayer: AudioPlayer = AudioPlayer()
    private var recordingTimerJob: Job? = null

    init {
        loadConversationAndAdvice()
        viewModelScope.launch {
            RealtimeNotificationMonitor.conversationRefreshSignal.collect {
                refreshConversationSilently()
            }
        }
    }

    fun refreshConversationSilently() {
        viewModelScope.launch {
            repository.getConversation().collect { result ->
                result.onSuccess { conv ->
                    val hasDoc = conv.hasAssignedDoctor &&
                            conv.doctorId != null &&
                            conv.doctorId > 0 &&
                            conv.doctorName.isNotBlank()

                    _uiState.value = _uiState.value.copy(
                        conversation = conv,
                        messages = conv.messages,
                        hasAssignedDoctor = hasDoc,
                        assignedDoctorName = if (hasDoc) conv.doctorName else "",
                        assignedDoctorSpecialty = if (hasDoc) conv.doctorSpecialty else "",
                        assignedDoctorClinic = if (hasDoc) conv.doctorClinic else "",
                        isLoading = false,
                        errorMessage = null
                    )
                }
            }
        }
    }

    fun onEvent(event: PatientDoctorAdviceUiEvent) {
        when (event) {
            PatientDoctorAdviceUiEvent.OnScreenOpened,
            PatientDoctorAdviceUiEvent.OnRetryClicked,
            PatientDoctorAdviceUiEvent.OnRefresh -> {
                loadConversationAndAdvice()
            }
            is PatientDoctorAdviceUiEvent.OnInputTextChanged -> {
                _uiState.value = _uiState.value.copy(
                    inputText = event.text,
                    sendErrorMessage = null
                )
            }
            is PatientDoctorAdviceUiEvent.OnFilePicked -> {
                handleFilePicked(event.uri, event.context)
            }
            PatientDoctorAdviceUiEvent.OnRemoveAttachment -> {
                clearAttachment()
            }
            PatientDoctorAdviceUiEvent.OnSendMessageClicked -> {
                sendMessage()
            }
            is PatientDoctorAdviceUiEvent.OnOpenAttachment -> {
                openAttachment(event.message, event.context)
            }
            is PatientDoctorAdviceUiEvent.OnStartRecording -> {
                startRecording(event.context)
            }
            PatientDoctorAdviceUiEvent.OnStopRecording -> {
                stopRecording()
            }
            PatientDoctorAdviceUiEvent.OnCancelRecording -> {
                cancelRecording()
            }
            PatientDoctorAdviceUiEvent.OnTogglePlayAudioPreview -> {
                togglePlayAudioPreview()
            }
            is PatientDoctorAdviceUiEvent.OnTogglePlayMessageAudio -> {
                togglePlayMessageAudio(event.message, event.context)
            }
            PatientDoctorAdviceUiEvent.OnBackClicked -> {}
            PatientDoctorAdviceUiEvent.OnNotificationClicked -> {}
            is PatientDoctorAdviceUiEvent.OnNavTabSelected -> {}
        }
    }

    fun loadConversationAndAdvice() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            repository.getConversation().collect { result ->
                result.fold(
                    onSuccess = { conv ->
                        val hasDoc = conv.hasAssignedDoctor &&
                                conv.doctorId != null &&
                                conv.doctorId > 0 &&
                                conv.doctorName.isNotBlank()

                        val docName = if (hasDoc) conv.doctorName else ""
                        val docSpec = if (hasDoc) conv.doctorSpecialty else ""
                        val docClinic = if (hasDoc) conv.doctorClinic else ""

                        _uiState.value = _uiState.value.copy(
                            conversation = conv,
                            messages = conv.messages,
                            hasAssignedDoctor = hasDoc,
                            assignedDoctorName = docName,
                            assignedDoctorSpecialty = docSpec,
                            assignedDoctorClinic = docClinic,
                            isLoading = false,
                            errorMessage = null
                        )
                    },
                    onFailure = { err ->
                        loadLegacyAdvice(err.message ?: "Failed to load consultation thread")
                    }
                )
            }
        }
    }

    private fun loadLegacyAdvice(originalError: String) {
        viewModelScope.launch {
            repository.getPatientAdvice().collect { result ->
                result.fold(
                    onSuccess = { list ->
                        val latestDoctorName = list.firstOrNull { it.doctorName.isNotBlank() }?.doctorName ?: ""
                        _uiState.value = _uiState.value.copy(
                            adviceList = list,
                            hasAssignedDoctor = latestDoctorName.isNotBlank(),
                            assignedDoctorName = latestDoctorName,
                            isLoading = false,
                            errorMessage = null
                        )
                    },
                    onFailure = {
                        _uiState.value = _uiState.value.copy(
                            isLoading = false,
                            errorMessage = originalError
                        )
                    }
                )
            }
        }
    }

    // -------------------------------------------------------------------------
    // Voice Recording & Playback Handlers
    // -------------------------------------------------------------------------

    private fun startRecording(context: Context) {
        if (!_uiState.value.hasAssignedDoctor) {
            _uiState.value = _uiState.value.copy(sendErrorMessage = "Cannot record voice note: No doctor is currently assigned.")
            return
        }
        if (_uiState.value.isRecordingAudio) return

        clearAttachment()
        audioPlayer.stop()

        val recorder = AudioRecorder(context)
        audioRecorder = recorder

        val voiceDir = File(context.cacheDir, "voice_recordings").apply { mkdirs() }
        val tempFile = File(voiceDir, "voice_rec_${System.currentTimeMillis()}.m4a")

        val startResult = recorder.start(tempFile)
        if (startResult.isSuccess) {
            _uiState.value = _uiState.value.copy(
                isRecordingAudio = true,
                recordingDurationSeconds = 0,
                recordedAudioFile = tempFile,
                recordedAudioDurationMs = 0L,
                isPlayingAudioPreview = false,
                sendErrorMessage = null
            )

            recordingTimerJob?.cancel()
            recordingTimerJob = viewModelScope.launch {
                var seconds = 0
                while (isActive && _uiState.value.isRecordingAudio) {
                    delay(1000L)
                    seconds++
                    _uiState.value = _uiState.value.copy(recordingDurationSeconds = seconds)
                }
            }
        } else {
            _uiState.value = _uiState.value.copy(
                isRecordingAudio = false,
                sendErrorMessage = "Could not initialize audio recording. Please verify microphone permission."
            )
        }
    }

    private fun stopRecording() {
        if (!_uiState.value.isRecordingAudio) return

        recordingTimerJob?.cancel()
        recordingTimerJob = null

        val durationMs = audioRecorder?.stop() ?: 0L
        audioRecorder = null

        val recordedFile = _uiState.value.recordedAudioFile
        if (recordedFile != null && recordedFile.exists() && recordedFile.length() > 0) {
            val bytes = try { recordedFile.readBytes() } catch (_: Exception) { null }
            if (bytes != null && bytes.isNotEmpty()) {
                val fileName = "voice_note_${System.currentTimeMillis()}.m4a"
                val durationFormatted = formatSeconds((durationMs / 1000).toInt().coerceAtLeast(1))

                _uiState.value = _uiState.value.copy(
                    isRecordingAudio = false,
                    recordedAudioDurationMs = durationMs,
                    selectedAttachmentUri = Uri.fromFile(recordedFile),
                    selectedAttachmentBytes = bytes,
                    selectedAttachmentName = fileName,
                    selectedAttachmentType = "audio",
                    selectedAttachmentMime = "audio/mp4",
                    selectedAttachmentSizeBytes = recordedFile.length(),
                    selectedAttachmentSizeFormatted = "$durationFormatted (${formatBytes(recordedFile.length())})",
                    sendErrorMessage = null
                )
                return
            }
        }

        // Recording was too short or empty
        _uiState.value = _uiState.value.copy(
            isRecordingAudio = false,
            recordedAudioFile = null,
            recordedAudioDurationMs = 0L,
            sendErrorMessage = "Voice recording was too short."
        )
    }

    private fun cancelRecording() {
        recordingTimerJob?.cancel()
        recordingTimerJob = null
        audioRecorder?.cancel()
        audioRecorder = null
        audioPlayer.stop()
        clearAttachment()
        _uiState.value = _uiState.value.copy(
            isRecordingAudio = false,
            recordingDurationSeconds = 0,
            recordedAudioFile = null,
            recordedAudioDurationMs = 0L,
            isPlayingAudioPreview = false,
            sendErrorMessage = null
        )
    }

    private fun togglePlayAudioPreview() {
        val file = _uiState.value.recordedAudioFile ?: return
        if (audioPlayer.isPlaying) {
            audioPlayer.pause()
            _uiState.value = _uiState.value.copy(isPlayingAudioPreview = false)
        } else {
            _uiState.value = _uiState.value.copy(isPlayingAudioPreview = true)
            audioPlayer.play(
                uriOrPath = file.absolutePath,
                onCompletion = {
                    _uiState.value = _uiState.value.copy(isPlayingAudioPreview = false)
                },
                onError = { err ->
                    _uiState.value = _uiState.value.copy(
                        isPlayingAudioPreview = false,
                        sendErrorMessage = "Preview error: $err"
                    )
                }
            )
        }
    }

    private fun togglePlayMessageAudio(message: DoctorPatientMessageItem, context: Context) {
        if (_uiState.value.playingMessageId == message.id && audioPlayer.isPlaying) {
            audioPlayer.stop()
            _uiState.value = _uiState.value.copy(playingMessageId = null)
            return
        }

        // Cache or download audio file first
        val fileName = message.attachmentName ?: "voice_${message.id}.m4a"
        val targetDir = File(context.cacheDir, "attachments").apply { mkdirs() }
        val targetFile = File(targetDir, "${message.id}_$fileName")

        if (targetFile.exists() && targetFile.length() > 0) {
            playAudioFile(targetFile.absolutePath, message.id)
            return
        }

        // Download audio attachment
        _uiState.value = _uiState.value.copy(downloadingMessageId = message.id)
        viewModelScope.launch {
            repository.downloadAttachment(message.id, targetFile).collect { result ->
                _uiState.value = _uiState.value.copy(downloadingMessageId = null)
                result.fold(
                    onSuccess = { file ->
                        playAudioFile(file.absolutePath, message.id)
                    },
                    onFailure = { err ->
                        Toast.makeText(context, "Could not load audio: ${err.message}", Toast.LENGTH_SHORT).show()
                    }
                )
            }
        }
    }

    private fun playAudioFile(path: String, messageId: Int) {
        _uiState.value = _uiState.value.copy(playingMessageId = messageId)
        audioPlayer.play(
            uriOrPath = path,
            onCompletion = {
                _uiState.value = _uiState.value.copy(playingMessageId = null)
            },
            onError = { err ->
                _uiState.value = _uiState.value.copy(playingMessageId = null)
                Log.e("PatientAdviceVM", "Audio playback error: $err")
            }
        )
    }

    // -------------------------------------------------------------------------
    // Document / Image Pickers & Attachments
    // -------------------------------------------------------------------------

    private fun handleFilePicked(uri: Uri, context: Context) {
        val fileName = ReportFileHelper.getFileName(context, uri)
        val fileSize = ReportFileHelper.getFileSize(context, uri)

        val maxBytes = 10 * 1024 * 1024L // 10MB
        if (fileSize > maxBytes) {
            _uiState.value = _uiState.value.copy(
                sendErrorMessage = "File size (${formatBytes(fileSize)}) exceeds maximum allowed 10 MB limit."
            )
            return
        }

        val ext = fileName.substringAfterLast('.', "").lowercase(Locale.ROOT)
        val validExts = setOf("pdf", "jpg", "jpeg", "png", "m4a", "aac", "wav")
        if (ext.isNotEmpty() && ext !in validExts) {
            _uiState.value = _uiState.value.copy(
                sendErrorMessage = "Unsupported file type (.$ext). Please select a PDF, JPG, or PNG report."
            )
            return
        }

        val bytes = try {
            context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
        } catch (e: Exception) {
            null
        }

        if (bytes == null || bytes.isEmpty()) {
            _uiState.value = _uiState.value.copy(
                sendErrorMessage = "Could not read the selected document."
            )
            return
        }

        val mime = context.contentResolver.getType(uri) ?: when (ext) {
            "pdf" -> "application/pdf"
            "png" -> "image/png"
            "m4a", "aac" -> "audio/mp4"
            else -> "image/jpeg"
        }
        val type = when {
            ext == "pdf" || mime == "application/pdf" -> "pdf"
            ext in setOf("m4a", "aac", "wav") || mime.startsWith("audio/") -> "audio"
            else -> "image"
        }

        _uiState.value = _uiState.value.copy(
            selectedAttachmentUri = uri,
            selectedAttachmentBytes = bytes,
            selectedAttachmentName = fileName,
            selectedAttachmentType = type,
            selectedAttachmentMime = mime,
            selectedAttachmentSizeBytes = fileSize.takeIf { it > 0 } ?: bytes.size.toLong(),
            selectedAttachmentSizeFormatted = formatBytes(if (fileSize > 0) fileSize else bytes.size.toLong()),
            sendErrorMessage = null
        )
    }

    private fun clearAttachment() {
        audioPlayer.stop()
        val oldFile = _uiState.value.recordedAudioFile
        if (oldFile != null && oldFile.exists()) {
            try { oldFile.delete() } catch (_: Exception) {}
        }

        _uiState.value = _uiState.value.copy(
            selectedAttachmentUri = null,
            selectedAttachmentBytes = null,
            selectedAttachmentName = null,
            selectedAttachmentType = null,
            selectedAttachmentMime = null,
            selectedAttachmentSizeBytes = 0L,
            selectedAttachmentSizeFormatted = "",
            recordedAudioFile = null,
            recordedAudioDurationMs = 0L,
            isPlayingAudioPreview = false,
            sendErrorMessage = null
        )
    }

    // -------------------------------------------------------------------------
    // Send Message Handler
    // -------------------------------------------------------------------------

    private fun sendMessage() {
        val state = _uiState.value

        if (!state.hasAssignedDoctor) {
            _uiState.value = _uiState.value.copy(
                sendErrorMessage = "Doctor messaging is available once a maternity doctor is assigned to your profile."
            )
            return
        }

        val text = state.inputText.trim()
        val hasAttachment = state.selectedAttachmentBytes != null && state.selectedAttachmentBytes.isNotEmpty()

        if (text.isBlank() && !hasAttachment) {
            _uiState.value = _uiState.value.copy(sendErrorMessage = "Please type a message or record a voice note")
            return
        }

        audioPlayer.stop()
        _uiState.value = _uiState.value.copy(isSending = true, sendErrorMessage = null)

        viewModelScope.launch {
            repository.sendMessage(
                messageText = text,
                subject = null,
                doctorId = state.conversation?.doctorId?.takeIf { it > 0 },
                fileBytes = state.selectedAttachmentBytes,
                fileName = state.selectedAttachmentName,
                mimeType = state.selectedAttachmentMime
            ).collect { result ->
                result.fold(
                    onSuccess = { newMsg ->
                        val updatedList = _uiState.value.messages + newMsg
                        _uiState.value = _uiState.value.copy(
                            messages = updatedList,
                            inputText = "",
                            selectedAttachmentUri = null,
                            selectedAttachmentBytes = null,
                            selectedAttachmentName = null,
                            selectedAttachmentType = null,
                            selectedAttachmentMime = null,
                            selectedAttachmentSizeBytes = 0L,
                            selectedAttachmentSizeFormatted = "",
                            recordedAudioFile = null,
                            recordedAudioDurationMs = 0L,
                            isPlayingAudioPreview = false,
                            isSending = false,
                            sendErrorMessage = null
                        )
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            isSending = false,
                            sendErrorMessage = err.message ?: "Failed to send message. Please try again."
                        )
                    }
                )
            }
        }
    }

    private fun openAttachment(message: DoctorPatientMessageItem, context: Context) {
        val ext = when (message.attachmentType) {
            "pdf" -> "pdf"
            "audio" -> "m4a"
            else -> "jpg"
        }
        val fileName = message.attachmentName ?: "report_${message.id}.$ext"
        val targetDir = File(context.cacheDir, "attachments").apply { mkdirs() }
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
                        Toast.makeText(context, "Could not open attachment: ${err.message}", Toast.LENGTH_LONG).show()
                    }
                )
            }
        }
    }

    private fun formatBytes(bytes: Long): String {
        return when {
            bytes < 1024 -> "$bytes B"
            bytes < 1024 * 1024 -> String.format(Locale.US, "%.1f KB", bytes / 1024.0)
            else -> String.format(Locale.US, "%.1f MB", bytes / (1024.0 * 1024.0))
        }
    }

    private fun formatSeconds(sec: Int): String {
        val m = sec / 60
        val s = sec % 60
        return String.format(Locale.US, "%02d:%02d", m, s)
    }

    override fun onCleared() {
        super.onCleared()
        recordingTimerJob?.cancel()
        audioRecorder?.cancel()
        audioPlayer.release()
    }

    class Factory(private val repository: PatientAdviceRepository) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return PatientDoctorAdviceViewModel(repository) as T
        }
    }
}
