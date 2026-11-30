package com.example.SIMATS.ui.ai

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.SIMATS.data.model.ChatMessage
import com.example.SIMATS.data.model.MessageSender
import com.example.SIMATS.data.remote.RetrofitClient
import com.example.SIMATS.data.repository.AiChatRepository
import com.example.SIMATS.data.repository.AiChatRepositoryImpl
import com.example.SIMATS.ui.components.MessageTimestampUtils
import com.example.SIMATS.ui.patientadvice.AudioPlayer
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.UUID

class AiChatViewModel(
    private val repository: AiChatRepository = AiChatRepositoryImpl()
) : ViewModel() {

    private val _uiState = MutableStateFlow(AiChatUiState())
    val uiState: StateFlow<AiChatUiState> = _uiState.asStateFlow()

    private var audioRecorder: WavAudioRecorder? = null
    private val audioPlayer = AudioPlayer()
    private var recordingTimerJob: Job? = null
    private var currentRecordingFile: File? = null

    init {
        loadInitialMessages()
    }

    private fun generateConversationId(): String {
        val ts = System.currentTimeMillis()
        val randomSuffix = UUID.randomUUID().toString().replace("-", "").take(6)
        return "conv_${ts}_$randomSuffix"
    }

    fun onEvent(event: AiChatUiEvent) {
        when (event) {
            is AiChatUiEvent.OnInputQueryChanged -> {
                _uiState.value = _uiState.value.copy(inputQuery = event.query)
            }
            AiChatUiEvent.OnSendMessageClicked -> {
                sendUserMessage(_uiState.value.inputQuery)
            }
            is AiChatUiEvent.OnSuggestionClicked -> {
                _uiState.value = _uiState.value.copy(inputQuery = event.suggestion)
                sendUserMessage(event.suggestion)
            }
            is AiChatUiEvent.OnNavTabSelected -> {
                _uiState.value = _uiState.value.copy(selectedNavIndex = event.index)
            }
            AiChatUiEvent.OnRetryClicked -> {
                loadInitialMessages()
            }
            AiChatUiEvent.OnBackClicked -> {}
            AiChatUiEvent.OnNotificationClicked -> {}

            // Conversation Management
            AiChatUiEvent.OnNewChatClicked -> {
                val newConvId = generateConversationId()
                _uiState.value = _uiState.value.copy(
                    currentConversationId = newConvId,
                    selectedSessionId = null,
                    messages = emptyList(),
                    isHistoryDrawerOpen = false,
                    errorMessage = null
                )
            }
            AiChatUiEvent.OnOpenHistoryClicked -> {
                _uiState.value = _uiState.value.copy(isHistoryDrawerOpen = true)
            }
            AiChatUiEvent.OnDismissHistoryClicked -> {
                _uiState.value = _uiState.value.copy(isHistoryDrawerOpen = false)
            }
            is AiChatUiEvent.OnSelectSession -> {
                val selected = _uiState.value.sessions.find { it.id == event.sessionId }
                if (selected != null) {
                    _uiState.value = _uiState.value.copy(
                        currentConversationId = selected.id,
                        selectedSessionId = selected.id,
                        messages = selected.messages,
                        isHistoryDrawerOpen = false,
                        errorMessage = null
                    )
                }
            }
            AiChatUiEvent.OnClearChatClicked -> {
                _uiState.value = _uiState.value.copy(showClearConfirmDialog = true)
            }
            AiChatUiEvent.OnConfirmClearChat -> {
                val newConvId = generateConversationId()
                _uiState.value = _uiState.value.copy(
                    currentConversationId = newConvId,
                    messages = emptyList(),
                    selectedSessionId = null,
                    showClearConfirmDialog = false
                )
            }
            AiChatUiEvent.OnDismissClearDialog -> {
                _uiState.value = _uiState.value.copy(showClearConfirmDialog = false)
            }

            // Image Attachment
            is AiChatUiEvent.OnImageSelected -> {
                _uiState.value = _uiState.value.copy(
                    selectedImageUri = event.uri,
                    selectedImageBytes = event.bytes,
                    selectedImageMimeType = event.mimeType,
                    selectedImageName = event.fileName,
                    errorMessage = null
                )
            }
            AiChatUiEvent.OnRemoveImageClicked -> {
                _uiState.value = _uiState.value.copy(
                    selectedImageUri = null,
                    selectedImageBytes = null,
                    selectedImageMimeType = null,
                    selectedImageName = null
                )
            }

            // Voice Note Events
            is AiChatUiEvent.OnStartRecording -> {
                startRecording(event.context)
            }
            AiChatUiEvent.OnStopRecording -> {
                stopRecording()
            }
            AiChatUiEvent.OnCancelRecording -> {
                cancelRecording()
            }
            AiChatUiEvent.OnTogglePlayAudioPreview -> {
                togglePlayAudioPreview()
            }
            is AiChatUiEvent.OnTogglePlayMessageAudio -> {
                togglePlayMessageAudio(event.message)
            }
            AiChatUiEvent.OnRemoveAudioClicked -> {
                removeAudioPreview()
            }
        }
    }

    private fun startRecording(context: Context) {
        audioPlayer.stop()
        _uiState.value = _uiState.value.copy(
            isPlayingAudioPreview = false,
            playingMessageId = null
        )

        val outputFile = File(context.cacheDir, "voice_ai_${System.currentTimeMillis()}.wav")
        currentRecordingFile = outputFile
        audioRecorder = WavAudioRecorder(context)

        val result = audioRecorder?.start(outputFile)
        if (result?.isSuccess == true) {
            _uiState.value = _uiState.value.copy(
                isRecordingAudio = true,
                recordingDurationSeconds = 0,
                recordedAudioFile = null,
                recordedAudioDurationMs = 0L,
                errorMessage = null
            )
            recordingTimerJob?.cancel()
            recordingTimerJob = viewModelScope.launch {
                var seconds = 0
                while (_uiState.value.isRecordingAudio) {
                    delay(1000)
                    seconds++
                    _uiState.value = _uiState.value.copy(recordingDurationSeconds = seconds)
                }
            }
        } else {
            _uiState.value = _uiState.value.copy(
                isRecordingAudio = false,
                errorMessage = "Could not initialize microphone recording"
            )
        }
    }

    private fun stopRecording() {
        recordingTimerJob?.cancel()
        recordingTimerJob = null
        val duration = audioRecorder?.stop() ?: 0L
        val recordedFile = currentRecordingFile

        if (recordedFile != null && recordedFile.exists() && recordedFile.length() > 0) {
            _uiState.value = _uiState.value.copy(
                isRecordingAudio = false,
                recordedAudioFile = recordedFile,
                recordedAudioDurationMs = duration,
                isTranscribingAudio = true
            )

            // Local Speech-To-Text Transcription via FastAPI
            viewModelScope.launch {
                repository.transcribeAudio(recordedFile).collect { result ->
                    result.onSuccess { transcribeData ->
                        val text = transcribeData.text?.trim()
                        if (!text.isNullOrBlank()) {
                            // Populate recognized transcript into input for user review/correction
                            _uiState.value = _uiState.value.copy(
                                inputQuery = text,
                                isTranscribingAudio = false
                            )
                        } else {
                            _uiState.value = _uiState.value.copy(isTranscribingAudio = false)
                        }
                    }.onFailure {
                        _uiState.value = _uiState.value.copy(isTranscribingAudio = false)
                    }
                }
            }
        } else {
            _uiState.value = _uiState.value.copy(
                isRecordingAudio = false,
                recordedAudioFile = null,
                recordedAudioDurationMs = 0L,
                errorMessage = "No audio recorded"
            )
        }
    }

    private fun cancelRecording() {
        recordingTimerJob?.cancel()
        recordingTimerJob = null
        audioRecorder?.cancel()
        currentRecordingFile?.let { if (it.exists()) it.delete() }
        currentRecordingFile = null
        _uiState.value = _uiState.value.copy(
            isRecordingAudio = false,
            recordingDurationSeconds = 0
        )
    }

    private fun togglePlayAudioPreview() {
        val file = _uiState.value.recordedAudioFile ?: return
        if (_uiState.value.isPlayingAudioPreview) {
            audioPlayer.stop()
            _uiState.value = _uiState.value.copy(isPlayingAudioPreview = false)
        } else {
            _uiState.value = _uiState.value.copy(isPlayingAudioPreview = true)
            audioPlayer.play(
                uriOrPath = file.absolutePath,
                onCompletion = {
                    _uiState.value = _uiState.value.copy(isPlayingAudioPreview = false)
                },
                onError = {
                    _uiState.value = _uiState.value.copy(isPlayingAudioPreview = false)
                }
            )
        }
    }

    private fun togglePlayMessageAudio(message: ChatMessage) {
        if (_uiState.value.playingMessageId == message.id) {
            audioPlayer.stop()
            _uiState.value = _uiState.value.copy(playingMessageId = null)
        } else {
            val audioUrl = message.audioUrl
            if (audioUrl.isNullOrBlank()) return
            val resolvedUrl = resolveAudioUrl(audioUrl)

            _uiState.value = _uiState.value.copy(
                playingMessageId = message.id,
                isPlayingAudioPreview = false
            )
            audioPlayer.play(
                uriOrPath = resolvedUrl,
                onCompletion = {
                    _uiState.value = _uiState.value.copy(playingMessageId = null)
                },
                onError = {
                    _uiState.value = _uiState.value.copy(
                        playingMessageId = null,
                        errorMessage = "Audio playback failed"
                    )
                }
            )
        }
    }

    private fun removeAudioPreview() {
        if (_uiState.value.isPlayingAudioPreview) {
            audioPlayer.stop()
        }
        currentRecordingFile?.let { if (it.exists()) it.delete() }
        currentRecordingFile = null
        _uiState.value = _uiState.value.copy(
            recordedAudioFile = null,
            recordedAudioDurationMs = 0L,
            isPlayingAudioPreview = false,
            isTranscribingAudio = false
        )
    }

    private fun resolveAudioUrl(urlOrPath: String?): String {
        if (urlOrPath.isNullOrBlank()) return ""
        if (urlOrPath.startsWith("http://") || urlOrPath.startsWith("https://") ||
            urlOrPath.startsWith("content://") || urlOrPath.startsWith("file://")
        ) {
            return urlOrPath
        }
        val localFile = File(urlOrPath)
        if (localFile.exists()) {
            return localFile.absolutePath
        }
        val base = RetrofitClient.BASE_URL.trimEnd('/')
        val clean = urlOrPath.trimStart('/')
        return if (clean.startsWith("momora-AI/")) {
            base.substringBeforeLast("momora-AI") + clean
        } else {
            "$base/$clean"
        }
    }

    private fun loadInitialMessages() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            repository.getInitialChatMessages().collect { result ->
                result.onSuccess { rawList ->
                    val cleanList = rawList.map { sanitizeChatMessage(it) }
                    val sessions = groupMessagesIntoSessions(cleanList)
                    val initialConvId = generateConversationId()

                    _uiState.value = _uiState.value.copy(
                        allHistoryMessages = cleanList,
                        sessions = sessions,
                        currentConversationId = initialConvId,
                        selectedSessionId = null,
                        messages = emptyList(), // Clean canvas on screen open
                        isLoading = false,
                        errorMessage = null
                    )
                }.onFailure { err ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        errorMessage = err.message ?: "Failed to load chat history"
                    )
                }
            }
        }
    }

    private fun sendUserMessage(queryText: String) {
        val trimmed = queryText.trim()
        val attachedUri = _uiState.value.selectedImageUri
        val attachedBytes = _uiState.value.selectedImageBytes
        val attachedMime = _uiState.value.selectedImageMimeType
        val attachedName = _uiState.value.selectedImageName
        val attachedAudioFile = _uiState.value.recordedAudioFile

        if ((trimmed.isBlank() && attachedBytes == null && attachedAudioFile == null) || _uiState.value.isLoading) {
            return
        }

        val displayText = if (trimmed.isNotBlank()) {
            trimmed
        } else if (attachedAudioFile != null) {
            "Voice note"
        } else {
            "Please analyze this image"
        }

        val activeConvId = _uiState.value.currentConversationId ?: generateConversationId()
        val tempId = "temp_${System.currentTimeMillis()}"
        val nowEpoch = System.currentTimeMillis()
        val utcIso = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }.format(Date(nowEpoch))

        val userMsg = ChatMessage(
            id = tempId,
            conversationId = activeConvId,
            sender = MessageSender.USER,
            text = displayText,
            imageUrl = attachedUri?.toString(),
            audioUrl = attachedAudioFile?.absolutePath,
            timestampText = MessageTimestampUtils.formatAiTimestamp(MessageSender.USER, utcIso, nowEpoch),
            created_at = utcIso,
            timestampMillis = nowEpoch
        )

        // Stop any audio preview
        if (_uiState.value.isPlayingAudioPreview) {
            audioPlayer.stop()
        }

        val updatedCurrentMessages = _uiState.value.messages + userMsg
        val updatedAllMessages = _uiState.value.allHistoryMessages + userMsg
        val updatedSessions = groupMessagesIntoSessions(updatedAllMessages)

        _uiState.value = _uiState.value.copy(
            currentConversationId = activeConvId,
            selectedSessionId = activeConvId,
            messages = updatedCurrentMessages,
            allHistoryMessages = updatedAllMessages,
            sessions = updatedSessions,
            inputQuery = "",
            selectedImageUri = null,
            selectedImageBytes = null,
            selectedImageMimeType = null,
            selectedImageName = null,
            recordedAudioFile = null,
            recordedAudioDurationMs = 0L,
            isPlayingAudioPreview = false,
            isTranscribingAudio = false,
            isLoading = true,
            errorMessage = null
        )

        viewModelScope.launch {
            repository.sendMessage(
                userText = displayText,
                conversationId = activeConvId,
                imageBytes = attachedBytes,
                imageMimeType = attachedMime,
                fileName = attachedName,
                audioFile = attachedAudioFile
            ).collect { result ->
                result.onSuccess { sendData ->
                    val rawAiMessage = sendData.toChatMessage()
                    val resolvedConvId = sendData.conversation_id ?: activeConvId
                    val aiMessage = sanitizeChatMessage(rawAiMessage).copy(conversationId = resolvedConvId)
                    val officialQuestionId = sendData.question_id?.toString()
                    val serverImageUrl = sendData.imageUrl
                    val serverAudioUrl = sendData.audioUrl

                    val currentMessages = _uiState.value.messages
                    val reconciledCurrent = currentMessages.map { msg ->
                        if (msg.id == tempId) {
                            msg.copy(
                                id = officialQuestionId ?: msg.id,
                                conversationId = resolvedConvId,
                                imageUrl = serverImageUrl ?: msg.imageUrl,
                                audioUrl = serverAudioUrl ?: msg.audioUrl
                            )
                        } else {
                            msg
                        }
                    } + aiMessage

                    val allMessages = _uiState.value.allHistoryMessages
                    val reconciledAll = allMessages.map { msg ->
                        if (msg.id == tempId) {
                            msg.copy(
                                id = officialQuestionId ?: msg.id,
                                conversationId = resolvedConvId,
                                imageUrl = serverImageUrl ?: msg.imageUrl,
                                audioUrl = serverAudioUrl ?: msg.audioUrl
                            )
                        } else {
                            msg
                        }
                    } + aiMessage

                    val newSessions = groupMessagesIntoSessions(reconciledAll)

                    _uiState.value = _uiState.value.copy(
                        currentConversationId = resolvedConvId,
                        selectedSessionId = resolvedConvId,
                        messages = reconciledCurrent,
                        allHistoryMessages = reconciledAll,
                        sessions = newSessions,
                        isLoading = false,
                        errorMessage = null
                    )
                }.onFailure { err ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        errorMessage = err.message ?: "Failed to send message"
                    )
                }
            }
        }
    }

    private fun sanitizeChatMessage(msg: ChatMessage): ChatMessage {
        val cleanText = stripMarkdownSymbols(msg.text)
        val cleanBullets = msg.bulletPoints.map { stripMarkdownSymbols(it) }
        val cleanFooter = msg.footerNote?.let { stripMarkdownSymbols(it) }
        val resolvedTimestamp = MessageTimestampUtils.formatAiTimestamp(
            sender = msg.sender,
            rawTimestamp = msg.created_at?.takeIf { it.isNotBlank() } ?: msg.timestampText,
            epochMillis = msg.timestampMillis
        )
        return msg.copy(
            text = cleanText,
            bulletPoints = cleanBullets,
            footerNote = cleanFooter,
            timestampText = resolvedTimestamp
        )
    }

    private fun stripMarkdownSymbols(raw: String): String {
        var s = raw.trim()
        s = s.replace(Regex("^#{1,6}\\s*", RegexOption.MULTILINE), "")
        s = s.replace(Regex("\\*\\*([^*]+)\\*\\*"), "$1")
        s = s.replace(Regex("\\*([^*]+)\\*"), "$1")
        s = s.replace(Regex("__([^_]+)__"), "$1")
        s = s.replace(Regex("_([^_]+)_"), "$1")
        s = s.replace(Regex("`([^`]+)`"), "$1")
        s = s.replace(Regex("^[\\s]*[-*]\\s+", RegexOption.MULTILINE), "• ")
        return s.trim()
    }

    private fun groupMessagesIntoSessions(messages: List<ChatMessage>): List<ChatSession> {
        if (messages.isEmpty()) return emptyList()

        val sessionMap = LinkedHashMap<String, MutableList<ChatMessage>>()

        for (msg in messages) {
            val convId = if (!msg.conversationId.isNullOrBlank()) {
                msg.conversationId
            } else {
                val dayKey = msg.created_at?.take(10)?.replace("-", "") ?: "legacy"
                "conv_legacy_$dayKey"
            }
            sessionMap.getOrPut(convId) { mutableListOf() }.add(msg)
        }

        val sessions = mutableListOf<ChatSession>()
        for ((convId, msgs) in sessionMap) {
            sessions.add(buildSession(convId, msgs))
        }

        return sessions
    }

    private fun buildSession(id: String, msgs: List<ChatMessage>): ChatSession {
        val firstUserMsg = msgs.firstOrNull { it.sender == MessageSender.USER }
        val rawTitle = firstUserMsg?.text ?: msgs.firstOrNull()?.text ?: "Pregnancy Wellness Chat"
        val title = if (rawTitle.length > 38) rawTitle.take(38) + "..." else rawTitle

        val lastMsg = msgs.lastOrNull()
        val rawPreview = lastMsg?.text ?: ""
        val preview = if (rawPreview.length > 65) rawPreview.take(65) + "..." else rawPreview

        val dateLabel = computeDateLabel(msgs.lastOrNull()?.created_at ?: msgs.firstOrNull()?.created_at)

        return ChatSession(
            id = id,
            title = title,
            dateLabel = dateLabel,
            previewText = preview,
            messageCount = msgs.size,
            messages = msgs
        )
    }

    private fun computeDateLabel(createdAt: String?): String {
        if (createdAt.isNullOrBlank()) return "Recent"
        val parsedDate = MessageTimestampUtils.parseDate(createdAt) ?: return "Recent"
        val df = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())
        val msgDay = df.parse(df.format(parsedDate))
        val today = df.parse(df.format(Date()))

        return if (msgDay != null && today != null) {
            val diffDays = (today.time - msgDay.time) / (1000 * 60 * 60 * 24)
            when (diffDays) {
                0L -> "Today"
                1L -> "Yesterday"
                in 2..6 -> "${diffDays} days ago"
                else -> SimpleDateFormat("d MMM", Locale.getDefault()).format(parsedDate)
            }
        } else "Recent"
    }

    override fun onCleared() {
        super.onCleared()
        recordingTimerJob?.cancel()
        audioRecorder?.cancel()
        audioPlayer.release()
    }

    class Factory(private val repository: AiChatRepository) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return AiChatViewModel(repository) as T
        }
    }
}
