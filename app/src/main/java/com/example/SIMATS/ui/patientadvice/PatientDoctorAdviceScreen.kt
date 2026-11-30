package com.example.SIMATS.ui.patientadvice

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.isImeVisible
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.example.SIMATS.data.model.DoctorPatientMessageItem
import com.example.SIMATS.ui.components.formatErrorMessage
import com.example.SIMATS.ui.components.sanitizeDoctorText
import com.example.SIMATS.ui.theme.MomoraBodyMuted
import com.example.SIMATS.ui.theme.MomoraLavenderCircleBg
import com.example.SIMATS.ui.theme.MomoraMintBadgeBg
import com.example.SIMATS.ui.theme.MomoraMintBadgeText
import com.example.SIMATS.ui.theme.MomoraPurpleDark
import com.example.SIMATS.ui.theme.MomoraPurplePrimary
import com.example.SIMATS.ui.theme.MomoraPurpleText
import com.example.SIMATS.ui.theme.MomoraScreenBackground
import java.io.File
import java.text.SimpleDateFormat
import java.util.Locale

@Composable
fun PatientDoctorAdviceScreen(
    viewModel: PatientDoctorAdviceViewModel,
    modifier: Modifier = Modifier,
    selectedNavIndex: Int = 3,
    onNavigateBack: () -> Unit = {},
    onNotificationClick: () -> Unit = {},
    onNavTabSelected: (Int) -> Unit = {}
) {
    val uiState by viewModel.uiState.collectAsState()
    val context = LocalContext.current

    BackHandler {
        onNavigateBack()
    }

    LaunchedEffect(Unit) {
        viewModel.onEvent(PatientDoctorAdviceUiEvent.OnScreenOpened)
    }

    // Attachment document/image picker (PDF, JPG, PNG)
    val attachmentPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri != null) {
            viewModel.onEvent(PatientDoctorAdviceUiEvent.OnFilePicked(uri, context))
        }
    }

    // Audio recording microphone permission launcher
    val recordAudioPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { isGranted ->
        if (isGranted) {
            viewModel.onEvent(PatientDoctorAdviceUiEvent.OnStartRecording(context))
        } else {
            Toast.makeText(context, "Microphone permission is required to record voice notes", Toast.LENGTH_SHORT).show()
        }
    }

    val onMicClicked = {
        val hasPerm = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
        if (hasPerm) {
            viewModel.onEvent(PatientDoctorAdviceUiEvent.OnStartRecording(context))
        } else {
            recordAudioPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    PatientDoctorAdviceScreenContent(
        modifier = modifier,
        uiState = uiState,
        selectedNavIndex = selectedNavIndex,
        onBackClick = onNavigateBack,
        onNotificationClick = onNotificationClick,
        onRetryClick = { viewModel.onEvent(PatientDoctorAdviceUiEvent.OnRetryClicked) },
        onInputTextChanged = { text -> viewModel.onEvent(PatientDoctorAdviceUiEvent.OnInputTextChanged(text)) },
        onAttachFileClick = {
            attachmentPickerLauncher.launch(
                arrayOf(
                    "application/pdf",
                    "image/jpeg",
                    "image/png",
                    "image/jpg"
                )
            )
        },
        onRemoveAttachmentClick = { viewModel.onEvent(PatientDoctorAdviceUiEvent.OnRemoveAttachment) },
        onSendMessageClick = { viewModel.onEvent(PatientDoctorAdviceUiEvent.OnSendMessageClicked) },
        onOpenAttachmentClick = { msg -> viewModel.onEvent(PatientDoctorAdviceUiEvent.OnOpenAttachment(msg, context)) },
        onMicClick = onMicClicked,
        onStopRecordingClick = { viewModel.onEvent(PatientDoctorAdviceUiEvent.OnStopRecording) },
        onCancelRecordingClick = { viewModel.onEvent(PatientDoctorAdviceUiEvent.OnCancelRecording) },
        onTogglePlayAudioPreviewClick = { viewModel.onEvent(PatientDoctorAdviceUiEvent.OnTogglePlayAudioPreview) },
        onTogglePlayMessageAudioClick = { msg -> viewModel.onEvent(PatientDoctorAdviceUiEvent.OnTogglePlayMessageAudio(msg, context)) },
        onNavTabSelected = onNavTabSelected
    )
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PatientDoctorAdviceScreenContent(
    modifier: Modifier = Modifier,
    uiState: PatientDoctorAdviceUiState = PatientDoctorAdviceUiState(),
    selectedNavIndex: Int = 3,
    onBackClick: () -> Unit = {},
    onNotificationClick: () -> Unit = {},
    onRetryClick: () -> Unit = {},
    onInputTextChanged: (String) -> Unit = {},
    onAttachFileClick: () -> Unit = {},
    onRemoveAttachmentClick: () -> Unit = {},
    onSendMessageClick: () -> Unit = {},
    onOpenAttachmentClick: (DoctorPatientMessageItem) -> Unit = {},
    onMicClick: () -> Unit = {},
    onStopRecordingClick: () -> Unit = {},
    onCancelRecordingClick: () -> Unit = {},
    onTogglePlayAudioPreviewClick: () -> Unit = {},
    onTogglePlayMessageAudioClick: (DoctorPatientMessageItem) -> Unit = {},
    onNavTabSelected: (Int) -> Unit = {}
) {
    val listState = rememberLazyListState()
    val isKeyboardOpen = WindowInsets.isImeVisible

    // Scroll to bottom when new messages arrive or when keyboard opens
    LaunchedEffect(uiState.messages.size) {
        if (uiState.messages.isNotEmpty()) {
            listState.animateScrollToItem(uiState.messages.size - 1)
        }
    }
    LaunchedEffect(isKeyboardOpen) {
        if (isKeyboardOpen && uiState.messages.isNotEmpty()) {
            listState.animateScrollToItem(uiState.messages.size - 1)
        }
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(MomoraScreenBackground)
            .statusBarsPadding()
    ) {
        // 1. Top Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape)
                    .background(Color.White)
                    .border(1.dp, Color(0xFFEFE8F4), CircleShape)
                    .clickable { onBackClick() },
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "←",
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Medium,
                    color = MomoraPurpleText
                )
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = "Contact My Doctor",
                    fontSize = 17.sp,
                    fontWeight = FontWeight.Bold,
                    color = MomoraPurpleDark
                )
                Text(
                    text = "Direct Maternity Consultation",
                    fontSize = 11.5.sp,
                    color = MomoraBodyMuted
                )
            }

            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape)
                    .background(Color.White)
                    .border(1.dp, Color(0xFFEFE8F4), CircleShape)
                    .clickable { onNotificationClick() },
                contentAlignment = Alignment.Center
            ) {
                BellIcon(
                    color = MomoraPurplePrimary,
                    modifier = Modifier.size(19.dp)
                )
            }
        }

        // 2. Doctor Info Banner
        AssignedDoctorBanner(
            hasAssignedDoctor = uiState.hasAssignedDoctor,
            doctorName = uiState.assignedDoctorName,
            specialty = uiState.assignedDoctorSpecialty,
            clinic = uiState.assignedDoctorClinic
        )

        // 3. Messages Feed / Content Area
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
        ) {
            when {
                // Loading State
                uiState.isLoading && uiState.messages.isEmpty() && uiState.adviceList.isEmpty() -> {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(24.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            CircularProgressIndicator(color = MomoraPurplePrimary, strokeWidth = 3.dp)
                            Spacer(modifier = Modifier.height(14.dp))
                            Text(
                                text = "Loading consultation thread...",
                                fontSize = 13.5.sp,
                                color = MomoraBodyMuted
                            )
                        }
                    }
                }

                // Error State
                uiState.errorMessage != null && uiState.messages.isEmpty() && uiState.adviceList.isEmpty() -> {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(24.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = formatErrorMessage(uiState.errorMessage),
                                fontSize = 14.sp,
                                color = Color(0xFFA94442),
                                textAlign = TextAlign.Center
                            )
                            Spacer(modifier = Modifier.height(14.dp))
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(50))
                                    .background(MomoraPurplePrimary)
                                    .clickable { onRetryClick() }
                                    .padding(horizontal = 24.dp, vertical = 10.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = "Retry",
                                    fontSize = 13.5.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.White
                                )
                            }
                        }
                    }
                }

                // No Doctor Assigned State
                !uiState.hasAssignedDoctor -> {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(24.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            modifier = Modifier.padding(horizontal = 16.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(64.dp)
                                    .clip(CircleShape)
                                    .background(MomoraLavenderCircleBg),
                                contentAlignment = Alignment.Center
                            ) {
                                AdviceDocIcon(
                                    color = MomoraPurplePrimary,
                                    modifier = Modifier.size(32.dp)
                                )
                            }

                            Spacer(modifier = Modifier.height(16.dp))

                            Text(
                                text = "No Maternity Doctor Assigned Yet",
                                fontSize = 17.sp,
                                fontWeight = FontWeight.Bold,
                                color = MomoraPurpleDark,
                                textAlign = TextAlign.Center
                            )

                            Spacer(modifier = Modifier.height(8.dp))

                            Text(
                                text = "Your account is not currently linked to an assigned maternity doctor. Once your care provider or clinic links your profile, you will be able to message your doctor and receive clinical guidance directly here.",
                                fontSize = 13.sp,
                                color = MomoraBodyMuted,
                                textAlign = TextAlign.Center,
                                lineHeight = 19.sp
                            )

                            Spacer(modifier = Modifier.height(20.dp))

                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(50))
                                    .background(MomoraPurplePrimary)
                                    .clickable { onRetryClick() }
                                    .padding(horizontal = 24.dp, vertical = 10.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = "Check Assignment",
                                    fontSize = 13.5.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.White
                                )
                            }
                        }
                    }
                }

                // Empty State with Assigned Doctor
                uiState.messages.isEmpty() && uiState.adviceList.isEmpty() -> {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(24.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            modifier = Modifier.padding(horizontal = 16.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(60.dp)
                                    .clip(CircleShape)
                                    .background(MomoraLavenderCircleBg),
                                contentAlignment = Alignment.Center
                            ) {
                                AdviceDocIcon(
                                    color = MomoraPurplePrimary,
                                    modifier = Modifier.size(30.dp)
                                )
                            }

                            Spacer(modifier = Modifier.height(14.dp))

                            Text(
                                text = "Start a conversation",
                                fontSize = 17.sp,
                                fontWeight = FontWeight.Bold,
                                color = MomoraPurpleDark
                            )

                            Spacer(modifier = Modifier.height(6.dp))

                            val docDisplay = uiState.assignedDoctorName.sanitizeDoctorText().ifBlank { "your doctor" }
                            Text(
                                text = "Send questions, symptoms, voice notes, or attach medical reports directly to $docDisplay.",
                                fontSize = 13.sp,
                                color = MomoraBodyMuted,
                                textAlign = TextAlign.Center,
                                lineHeight = 18.sp
                            )

                            Spacer(modifier = Modifier.height(16.dp))

                            // Suggested quick prompts
                            Column(
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                                horizontalAlignment = Alignment.CenterHorizontally
                            ) {
                                PromptChip("Report recent symptoms or concerns") {
                                    onInputTextChanged("Hello Doctor, I'd like to share an update on how I've been feeling.")
                                }
                                PromptChip("Share a CBC report or ultrasound scan") {
                                    onAttachFileClick()
                                }
                            }
                        }
                    }
                }

                // Messages List
                else -> {
                    LazyColumn(
                        state = listState,
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        items(uiState.messages, key = { it.id }) { msg ->
                            MessageBubble(
                                message = msg,
                                isDownloading = uiState.downloadingMessageId == msg.id,
                                isPlayingAudio = uiState.playingMessageId == msg.id,
                                onOpenAttachment = { onOpenAttachmentClick(msg) },
                                onTogglePlayAudio = { onTogglePlayMessageAudioClick(msg) }
                            )
                        }
                    }
                }
            }
        }

        // 4. Send Error Banner (if any)
        if (uiState.sendErrorMessage != null) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFFFDEDED))
                    .padding(horizontal = 16.dp, vertical = 8.dp)
            ) {
                Text(
                    text = uiState.sendErrorMessage,
                    fontSize = 12.sp,
                    color = Color(0xFFC62828),
                    lineHeight = 16.sp
                )
            }
        }

        // 5. Attachment Preview Strip (when file selected)
        if (uiState.selectedAttachmentUri != null) {
            AttachmentPreviewStrip(
                name = uiState.selectedAttachmentName ?: "Selected file",
                sizeFormatted = uiState.selectedAttachmentSizeFormatted,
                isPdf = uiState.selectedAttachmentType == "pdf",
                onRemove = onRemoveAttachmentClick
            )
        }

        // 6. Voice Note Recording / Preview / Input Bar
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .then(if (isKeyboardOpen) Modifier.imePadding() else Modifier)
        ) {
            BottomMessageInputBar(
                text = uiState.inputText,
                isSending = uiState.isSending,
                hasAttachment = uiState.selectedAttachmentUri != null,
                hasAssignedDoctor = uiState.hasAssignedDoctor,
                isRecordingAudio = uiState.isRecordingAudio,
                recordingDurationSeconds = uiState.recordingDurationSeconds,
                recordedAudioFile = uiState.recordedAudioFile,
                recordedAudioDurationMs = uiState.recordedAudioDurationMs,
                isPlayingAudioPreview = uiState.isPlayingAudioPreview,
                onTextChanged = onInputTextChanged,
                onAttachClick = onAttachFileClick,
                onSendClick = onSendMessageClick,
                onMicClick = onMicClick,
                onStopRecordingClick = onStopRecordingClick,
                onCancelRecordingClick = onCancelRecordingClick,
                onTogglePlayAudioPreviewClick = onTogglePlayAudioPreviewClick,
                onRemoveAudioPreviewClick = onRemoveAttachmentClick
            )
        }

        // 7. Bottom Navigation Bar (hidden while typing/keyboard is open)
        if (!isKeyboardOpen) {
            PatientBottomNavBar(
                selectedIndex = selectedNavIndex,
                onTabSelected = onNavTabSelected,
                modifier = Modifier.navigationBarsPadding()
            )
        }
    }
}

@Composable
private fun AssignedDoctorBanner(
    hasAssignedDoctor: Boolean,
    doctorName: String,
    specialty: String,
    clinic: String
) {
    if (!hasAssignedDoctor || doctorName.isBlank()) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 6.dp)
                .clip(RoundedCornerShape(16.dp))
                .background(Color.White)
                .border(1.dp, Color(0xFFEFE8F4), RoundedCornerShape(16.dp))
                .padding(horizontal = 14.dp, vertical = 10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(42.dp)
                            .clip(CircleShape)
                            .background(Color(0xFFF3EDF7)),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "–",
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                            color = MomoraBodyMuted
                        )
                    }

                    Spacer(modifier = Modifier.width(10.dp))

                    Column {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = "No Doctor Assigned",
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                                color = MomoraPurpleDark
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(4.dp))
                                    .background(Color(0xFFFFF3E0))
                                    .padding(horizontal = 5.dp, vertical = 1.5.dp)
                            ) {
                                Text(
                                    text = "Pending",
                                    fontSize = 9.5.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color(0xFFE65100)
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(2.dp))

                        Text(
                            text = "Maternity care team assignment in progress",
                            fontSize = 11.5.sp,
                            color = MomoraBodyMuted,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }
        return
    }

    val initials = extractInitials(doctorName)

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 6.dp)
            .clip(RoundedCornerShape(16.dp))
            .background(Color.White)
            .border(1.dp, Color(0xFFEFE8F4), RoundedCornerShape(16.dp))
            .padding(horizontal = 14.dp, vertical = 10.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(42.dp)
                        .clip(CircleShape)
                        .background(MomoraLavenderCircleBg),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = initials,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        color = MomoraPurplePrimary
                    )
                }

                Spacer(modifier = Modifier.width(10.dp))

                Column {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            text = doctorName.sanitizeDoctorText(),
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = MomoraPurpleDark
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(4.dp))
                                .background(MomoraMintBadgeBg)
                                .padding(horizontal = 5.dp, vertical = 1.5.dp)
                        ) {
                            Text(
                                text = "Active",
                                fontSize = 9.5.sp,
                                fontWeight = FontWeight.Bold,
                                color = MomoraMintBadgeText
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(2.dp))

                    val subtitle = if (specialty.isNotBlank() && clinic.isNotBlank()) {
                        "$specialty · $clinic"
                    } else if (specialty.isNotBlank()) {
                        specialty
                    } else if (clinic.isNotBlank()) {
                        clinic
                    } else {
                        "Maternity Care Specialist"
                    }

                    Text(
                        text = subtitle.sanitizeDoctorText(),
                        fontSize = 11.5.sp,
                        color = MomoraBodyMuted,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    }
}

@Composable
private fun MessageBubble(
    message: DoctorPatientMessageItem,
    isDownloading: Boolean,
    isPlayingAudio: Boolean,
    onOpenAttachment: () -> Unit,
    onTogglePlayAudio: () -> Unit
) {
    val isMe = message.isFromMe || message.senderRole == "patient"
    val isAudio = message.attachmentType == "audio" || message.attachmentName?.endsWith(".m4a", ignoreCase = true) == true

    Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = if (isMe) Alignment.End else Alignment.Start
    ) {
        if (!isMe) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.padding(start = 4.dp, bottom = 4.dp)
            ) {
                Text(
                    text = message.senderName.sanitizeDoctorText().ifBlank { "Doctor" },
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = MomoraPurpleDark
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = "Maternity Care",
                    fontSize = 10.sp,
                    color = MomoraBodyMuted
                )
            }
        }

        Box(
            modifier = Modifier
                .widthIn(min = 90.dp, max = 310.dp)
                .clip(
                    RoundedCornerShape(
                        topStart = 16.dp,
                        topEnd = 16.dp,
                        bottomStart = if (isMe) 16.dp else 4.dp,
                        bottomEnd = if (isMe) 4.dp else 16.dp
                    )
                )
                .background(
                    if (isMe) MomoraPurplePrimary else Color.White
                )
                .border(
                    width = 1.dp,
                    color = if (isMe) Color.Transparent else Color(0xFFEDE5F3),
                    shape = RoundedCornerShape(
                        topStart = 16.dp,
                        topEnd = 16.dp,
                        bottomStart = if (isMe) 16.dp else 4.dp,
                        bottomEnd = if (isMe) 4.dp else 16.dp
                    )
                )
                .padding(horizontal = 14.dp, vertical = 10.dp)
        ) {
            Column {
                // Quoted message reply reference
                if (!message.replyToText.isNullOrBlank()) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(6.dp))
                            .background(if (isMe) Color(0x33FFFFFF) else Color(0xFFF6F0FA))
                            .border(1.dp, if (isMe) Color(0x4DFFFFFF) else Color(0xFFE5D5EE), RoundedCornerShape(6.dp))
                            .padding(horizontal = 8.dp, vertical = 5.dp)
                    ) {
                        Column {
                            Text(
                                text = "↩ ${message.replyToSender?.takeIf { it.isNotBlank() } ?: "Reply"}",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isMe) Color.White else MomoraPurplePrimary
                            )
                            Text(
                                text = message.replyToText.sanitizeDoctorText(),
                                fontSize = 10.5.sp,
                                color = if (isMe) Color(0xFFF3E5F5) else MomoraPurpleDark,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                }

                // Optional Subject
                if (!message.subject.isNullOrBlank()) {
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(6.dp))
                            .background(if (isMe) Color(0x33FFFFFF) else Color(0xFFF3ECF8))
                            .padding(horizontal = 8.dp, vertical = 3.dp)
                    ) {
                        Text(
                            text = message.subject.sanitizeDoctorText(),
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (isMe) Color.White else MomoraPurpleDark
                        )
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                }

                // Message Text (if not a pure voice snippet)
                if (message.messageText.isNotBlank()) {
                    Text(
                        text = message.messageText.sanitizeDoctorText(),
                        fontSize = 13.5.sp,
                        color = if (isMe) Color.White else MomoraPurpleDark,
                        lineHeight = 18.sp
                    )
                }

                // Attachment Card (Audio or Document/Image)
                if (!message.attachmentName.isNullOrBlank() || !message.attachmentPath.isNullOrBlank()) {
                    if (message.messageText.isNotBlank()) {
                        Spacer(modifier = Modifier.height(8.dp))
                    }
                    if (isAudio) {
                        AudioVoiceMessageCard(
                            fileName = message.attachmentName ?: "Voice Note",
                            fileSize = message.attachmentSize,
                            isMe = isMe,
                            isPlaying = isPlayingAudio,
                            isDownloading = isDownloading,
                            onTogglePlay = onTogglePlayAudio
                        )
                    } else {
                        MessageAttachmentCard(
                            fileName = message.attachmentName ?: "Attached Document",
                            fileType = message.attachmentType ?: "file",
                            fileSize = message.attachmentSize,
                            isMe = isMe,
                            isDownloading = isDownloading,
                            onClick = onOpenAttachment
                        )
                    }
                }

                Spacer(modifier = Modifier.height(4.dp))

                // Timestamp & Read indicator
                Row(
                    modifier = Modifier.align(Alignment.End),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    val timeStr = message.timeFormatted.ifBlank {
                        formatAdviceTime(message.createdAt)
                    }
                    Text(
                        text = timeStr,
                        fontSize = 10.sp,
                        color = if (isMe) Color(0xCCFFFFFF) else MomoraBodyMuted
                    )
                    if (isMe) {
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = if (message.isRead) "✓✓ Read" else "✓ Sent",
                            fontSize = 9.5.sp,
                            fontWeight = FontWeight.Medium,
                            color = if (message.isRead) Color(0xFFD4EED8) else Color(0xCCFFFFFF)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AudioVoiceMessageCard(
    fileName: String,
    fileSize: Long?,
    isMe: Boolean,
    isPlaying: Boolean,
    isDownloading: Boolean,
    onTogglePlay: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(if (isMe) Color(0x2EFFFFFF) else Color(0xFFF7F2FA))
            .border(
                1.dp,
                if (isMe) Color(0x4DFFFFFF) else Color(0xFFE5D7EE),
                RoundedCornerShape(12.dp)
            )
            .clickable { onTogglePlay() }
            .padding(10.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth()
        ) {
            // Play / Pause Button
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .clip(CircleShape)
                    .background(if (isMe) Color.White else MomoraPurplePrimary),
                contentAlignment = Alignment.Center
            ) {
                if (isDownloading) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(16.dp),
                        strokeWidth = 2.dp,
                        color = if (isMe) MomoraPurplePrimary else Color.White
                    )
                } else if (isPlaying) {
                    Text(
                        text = "❚❚",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isMe) MomoraPurplePrimary else Color.White
                    )
                } else {
                    Text(
                        text = "▶",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isMe) MomoraPurplePrimary else Color.White
                    )
                }
            }

            Spacer(modifier = Modifier.width(10.dp))

            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = if (isPlaying) "Playing voice note..." else "Voice Note",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isMe) Color.White else MomoraPurpleDark
                    )
                    if (isPlaying) {
                        Spacer(modifier = Modifier.width(6.dp))
                        Box(
                            modifier = Modifier
                                .size(6.dp)
                                .clip(CircleShape)
                                .background(if (isMe) Color(0xFF80E89B) else Color(0xFF2E7D32))
                        )
                    }
                }

                val sizeText = fileSize?.let { formatBytesInline(it) } ?: ""
                Text(
                    text = if (sizeText.isNotBlank()) "Audio · $sizeText" else "Audio recording",
                    fontSize = 10.sp,
                    color = if (isMe) Color(0xCCFFFFFF) else MomoraBodyMuted
                )
            }
        }
    }
}

@Composable
private fun MessageAttachmentCard(
    fileName: String,
    fileType: String,
    fileSize: Long?,
    isMe: Boolean,
    isDownloading: Boolean,
    onClick: () -> Unit
) {
    val isPdf = fileType.equals("pdf", ignoreCase = true) || fileName.endsWith(".pdf", ignoreCase = true)
    val sizeText = fileSize?.let { formatBytesInline(it) } ?: ""

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(10.dp))
            .background(if (isMe) Color(0x22FFFFFF) else Color(0xFFF7F3FA))
            .border(
                1.dp,
                if (isMe) Color(0x44FFFFFF) else Color(0xFFE5DAEE),
                RoundedCornerShape(10.dp)
            )
            .clickable { onClick() }
            .padding(10.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth()
        ) {
            Box(
                modifier = Modifier
                    .size(34.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(if (isPdf) Color(0xFFFFEBEE) else Color(0xFFE8F5E9)),
                contentAlignment = Alignment.Center
            ) {
                if (isPdf) {
                    Text(
                        text = "PDF",
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFFD32F2F)
                    )
                } else {
                    Text(
                        text = "IMG",
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF2E7D32)
                    )
                }
            }

            Spacer(modifier = Modifier.width(10.dp))

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = fileName,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isMe) Color.White else MomoraPurpleDark,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                if (sizeText.isNotBlank()) {
                    Text(
                        text = "$sizeText · Tap to view",
                        fontSize = 10.sp,
                        color = if (isMe) Color(0xCCFFFFFF) else MomoraBodyMuted
                    )
                } else {
                    Text(
                        text = "Tap to view",
                        fontSize = 10.sp,
                        color = if (isMe) Color(0xCCFFFFFF) else MomoraBodyMuted
                    )
                }
            }

            if (isDownloading) {
                CircularProgressIndicator(
                    modifier = Modifier.size(18.dp),
                    strokeWidth = 2.dp,
                    color = if (isMe) Color.White else MomoraPurplePrimary
                )
            } else {
                Text(
                    text = "↗",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isMe) Color.White else MomoraPurplePrimary
                )
            }
        }
    }
}

@Composable
private fun AttachmentPreviewStrip(
    name: String,
    sizeFormatted: String,
    isPdf: Boolean,
    onRemove: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color.White)
            .border(1.dp, Color(0xFFEDE5F3), RoundedCornerShape(topStart = 12.dp, topEnd = 12.dp))
            .padding(horizontal = 16.dp, vertical = 8.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
            ) {
                Box(
                    modifier = Modifier
                        .size(30.dp)
                        .clip(RoundedCornerShape(6.dp))
                        .background(if (isPdf) Color(0xFFFFEBEE) else Color(0xFFE8F5E9)),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = if (isPdf) "PDF" else "IMG",
                        fontSize = 9.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isPdf) Color(0xFFD32F2F) else Color(0xFF2E7D32)
                    )
                }

                Spacer(modifier = Modifier.width(10.dp))

                Column {
                    Text(
                        text = name,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = MomoraPurpleDark,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    if (sizeFormatted.isNotBlank()) {
                        Text(
                            text = sizeFormatted,
                            fontSize = 10.5.sp,
                            color = MomoraBodyMuted
                        )
                    }
                }
            }

            Box(
                modifier = Modifier
                    .size(28.dp)
                    .clip(CircleShape)
                    .background(Color(0xFFF0EAF5))
                    .clickable { onRemove() },
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "✕",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = MomoraPurpleText
                )
            }
        }
    }
}

@Composable
private fun BottomMessageInputBar(
    text: String,
    isSending: Boolean,
    hasAttachment: Boolean,
    hasAssignedDoctor: Boolean,
    isRecordingAudio: Boolean,
    recordingDurationSeconds: Int,
    recordedAudioFile: File?,
    recordedAudioDurationMs: Long,
    isPlayingAudioPreview: Boolean,
    onTextChanged: (String) -> Unit,
    onAttachClick: () -> Unit,
    onSendClick: () -> Unit,
    onMicClick: () -> Unit,
    onStopRecordingClick: () -> Unit,
    onCancelRecordingClick: () -> Unit,
    onTogglePlayAudioPreviewClick: () -> Unit,
    onRemoveAudioPreviewClick: () -> Unit
) {
    if (!hasAssignedDoctor) {
        // Disabled banner when patient has no assigned doctor
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFFF9F6FA))
                .border(1.dp, Color(0xFFEFE8F4))
                .padding(horizontal = 16.dp, vertical = 14.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = "Doctor messaging will be enabled once your maternity doctor is assigned.",
                fontSize = 12.5.sp,
                color = MomoraBodyMuted,
                textAlign = TextAlign.Center
            )
        }
        return
    }

    // 1. ACTIVE VOICE RECORDING STATE
    if (isRecordingAudio) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color.White)
                .border(1.dp, Color(0xFFEDE5F3))
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
            ) {
                // Blinking red dot
                Box(
                    modifier = Modifier
                        .size(10.dp)
                        .clip(CircleShape)
                        .background(Color(0xFFE53935))
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "Recording...",
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFFE53935)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = formatSeconds(recordingDurationSeconds),
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Medium,
                    color = MomoraPurpleDark
                )
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                // Cancel/Trash Button
                Box(
                    modifier = Modifier
                        .size(38.dp)
                        .clip(CircleShape)
                        .background(Color(0xFFF5EEEE))
                        .clickable { onCancelRecordingClick() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "🗑",
                        fontSize = 15.sp
                    )
                }

                Spacer(modifier = Modifier.width(10.dp))

                // Stop / Finish Button
                Box(
                    modifier = Modifier
                        .size(38.dp)
                        .clip(CircleShape)
                        .background(MomoraPurplePrimary)
                        .clickable { onStopRecordingClick() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "✓",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                }
            }
        }
        return
    }

    // 2. RECORDED AUDIO PREVIEW STATE (Before Sending)
    if (recordedAudioFile != null) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color.White)
                .border(1.dp, Color(0xFFEDE5F3))
                .padding(horizontal = 14.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
            ) {
                // Play / Pause preview button
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .clip(CircleShape)
                        .background(MomoraPurplePrimary)
                        .clickable { onTogglePlayAudioPreviewClick() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = if (isPlayingAudioPreview) "❚❚" else "▶",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                }

                Spacer(modifier = Modifier.width(10.dp))

                Column {
                    Text(
                        text = "Voice Note (${formatDuration(recordedAudioDurationMs)})",
                        fontSize = 12.5.sp,
                        fontWeight = FontWeight.Bold,
                        color = MomoraPurpleDark
                    )
                    Text(
                        text = "Ready to send to doctor",
                        fontSize = 10.5.sp,
                        color = MomoraBodyMuted
                    )
                }
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                // Discard Button
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .clip(CircleShape)
                        .background(Color(0xFFF5EEEE))
                        .clickable { onRemoveAudioPreviewClick() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "✕",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFFC62828)
                    )
                }

                Spacer(modifier = Modifier.width(10.dp))

                // Send Button
                Box(
                    modifier = Modifier
                        .size(38.dp)
                        .clip(CircleShape)
                        .background(MomoraPurplePrimary)
                        .clickable(enabled = !isSending) { onSendClick() },
                    contentAlignment = Alignment.Center
                ) {
                    if (isSending) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(16.dp),
                            strokeWidth = 2.dp,
                            color = Color.White
                        )
                    } else {
                        Text(
                            text = "↑",
                            fontSize = 19.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }
            }
        }
        return
    }

    // 3. STANDARD IDLE COMPOSER STATE
    val canSend = (text.isNotBlank() || hasAttachment) && !isSending

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color.White)
            .padding(horizontal = 10.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        // Attachment Button (+)
        Box(
            modifier = Modifier
                .size(38.dp)
                .clip(CircleShape)
                .background(Color(0xFFF7F2FA))
                .clickable { onAttachClick() },
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = "📎",
                fontSize = 16.sp
            )
        }

        Spacer(modifier = Modifier.width(6.dp))

        // Text Input Field
        Box(
            modifier = Modifier
                .weight(1f)
                .clip(RoundedCornerShape(22.dp))
                .background(Color(0xFFF9F5FB))
                .border(1.dp, Color(0xFFEDE5F3), RoundedCornerShape(22.dp))
                .padding(horizontal = 14.dp, vertical = 9.dp)
        ) {
            if (text.isEmpty()) {
                Text(
                    text = "Message your doctor or attach report...",
                    fontSize = 12.5.sp,
                    color = Color(0xFFAAA0B2)
                )
            }
            BasicTextField(
                value = text,
                onValueChange = onTextChanged,
                maxLines = 4,
                textStyle = TextStyle(
                    fontSize = 13.sp,
                    color = MomoraPurpleDark
                ),
                cursorBrush = SolidColor(MomoraPurplePrimary),
                keyboardOptions = KeyboardOptions(
                    capitalization = KeyboardCapitalization.Sentences,
                    imeAction = ImeAction.Default
                ),
                modifier = Modifier.fillMaxWidth()
            )
        }

        Spacer(modifier = Modifier.width(6.dp))

        // Microphone Button for Voice Recording
        Box(
            modifier = Modifier
                .size(38.dp)
                .clip(CircleShape)
                .background(Color(0xFFF7F2FA))
                .clickable { onMicClick() },
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = "🎙",
                fontSize = 16.sp
            )
        }

        Spacer(modifier = Modifier.width(6.dp))

        // Send Button
        Box(
            modifier = Modifier
                .size(38.dp)
                .clip(CircleShape)
                .background(if (canSend) MomoraPurplePrimary else Color(0xFFD6CADC))
                .clickable(enabled = canSend) { onSendClick() },
            contentAlignment = Alignment.Center
        ) {
            if (isSending) {
                CircularProgressIndicator(
                    modifier = Modifier.size(16.dp),
                    strokeWidth = 2.dp,
                    color = Color.White
                )
            } else {
                Text(
                    text = "↑",
                    fontSize = 19.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
            }
        }
    }
}

@Composable
private fun PromptChip(text: String, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(Color.White)
            .border(1.dp, Color(0xFFE5D9EC), RoundedCornerShape(50))
            .clickable { onClick() }
            .padding(horizontal = 14.dp, vertical = 7.dp)
    ) {
        Text(
            text = text,
            fontSize = 12.sp,
            fontWeight = FontWeight.Medium,
            color = MomoraPurplePrimary
        )
    }
}

private fun extractInitials(name: String): String {
    val clean = name.replace("Dr.", "").replace("Dr", "").trim()
    val words = clean.split("\\s+".toRegex()).filter { it.isNotBlank() }
    return if (words.size >= 2) {
        "${words[0].first().uppercaseChar()}${words[1].first().uppercaseChar()}"
    } else if (words.isNotEmpty() && words[0].isNotEmpty()) {
        words[0].take(2).uppercase()
    } else {
        "DR"
    }
}

private fun formatAdviceTime(dateStr: String): String {
    if (dateStr.isBlank()) return ""
    return try {
        val parser = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US)
        val date = parser.parse(dateStr) ?: return dateStr
        val formatter = SimpleDateFormat("h:mm a", Locale.US)
        formatter.format(date)
    } catch (_: Exception) {
        dateStr
    }
}

private fun formatSeconds(totalSeconds: Int): String {
    val m = totalSeconds / 60
    val s = totalSeconds % 60
    return String.format(Locale.US, "%02d:%02d", m, s)
}

private fun formatDuration(ms: Long): String {
    val totalSeconds = (ms / 1000).toInt()
    val m = totalSeconds / 60
    val s = totalSeconds % 60
    return String.format(Locale.US, "%02d:%02d", m, s)
}

private fun formatBytesInline(bytes: Long): String {
    return when {
        bytes < 1024 -> "$bytes B"
        bytes < 1024 * 1024 -> String.format(Locale.US, "%.1f KB", bytes / 1024.0)
        else -> String.format(Locale.US, "%.1f MB", bytes / (1024.0 * 1024.0))
    }
}

@Composable
private fun PatientBottomNavBar(
    selectedIndex: Int,
    onTabSelected: (Int) -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(Color.White)
            .border(1.dp, Color(0xFFF0E8F4), RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp))
            .padding(top = 8.dp, bottom = 4.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceAround,
            verticalAlignment = Alignment.CenterVertically
        ) {
            NavTabItem(
                label = "Home",
                isSelected = selectedIndex == 0,
                onClick = { onTabSelected(0) },
                icon = { HomeNavIcon(color = if (selectedIndex == 0) MomoraPurplePrimary else MomoraBodyMuted, modifier = Modifier.size(20.dp)) }
            )
            NavTabItem(
                label = "Track",
                isSelected = selectedIndex == 1,
                onClick = { onTabSelected(1) },
                icon = { TrackNavIcon(color = if (selectedIndex == 1) MomoraPurplePrimary else MomoraBodyMuted, modifier = Modifier.size(20.dp)) }
            )
            NavTabItem(
                label = "AI",
                isSelected = selectedIndex == 2,
                onClick = { onTabSelected(2) },
                icon = { SparklesIcon(color = if (selectedIndex == 2) MomoraPurplePrimary else MomoraBodyMuted, modifier = Modifier.size(20.dp)) }
            )
            NavTabItem(
                label = "Care",
                isSelected = selectedIndex == 3,
                onClick = { onTabSelected(3) },
                icon = { CareNavIcon(color = if (selectedIndex == 3) MomoraPurplePrimary else MomoraBodyMuted, modifier = Modifier.size(20.dp)) }
            )
            NavTabItem(
                label = "Profile",
                isSelected = selectedIndex == 4,
                onClick = { onTabSelected(4) },
                icon = { UserNavIcon(color = if (selectedIndex == 4) MomoraPurplePrimary else MomoraBodyMuted, modifier = Modifier.size(20.dp)) }
            )
        }

        Spacer(modifier = Modifier.height(6.dp))

        Box(
            modifier = Modifier
                .align(Alignment.CenterHorizontally)
                .width(134.dp)
                .height(4.dp)
                .clip(RoundedCornerShape(50))
                .background(Color(0xFF333333))
        )
    }
}

@Composable
private fun NavTabItem(
    label: String,
    isSelected: Boolean,
    onClick: () -> Unit,
    icon: @Composable () -> Unit
) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier
            .clickable { onClick() }
            .padding(horizontal = 12.dp, vertical = 4.dp)
    ) {
        icon()
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = label,
            fontSize = 10.sp,
            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
            color = if (isSelected) MomoraPurplePrimary else MomoraBodyMuted
        )
    }
}

@Composable
private fun BellIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 1.8.dp.toPx()

        val bellPath = Path().apply {
            moveTo(w * 0.25f, h * 0.65f)
            lineTo(w * 0.75f, h * 0.65f)
            cubicTo(w * 0.70f, h * 0.40f, w * 0.65f, h * 0.25f, w * 0.50f, h * 0.25f)
            cubicTo(w * 0.35f, h * 0.25f, w * 0.30f, h * 0.40f, w * 0.25f, h * 0.65f)
            close()
        }
        drawPath(bellPath, color = color, style = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round))
        drawCircle(color = color, radius = strokeWidth * 1.2f, center = Offset(w * 0.50f, h * 0.78f))
    }
}

@Composable
private fun AdviceDocIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val stroke = 2.dp.toPx()

        val docPath = Path().apply {
            moveTo(w * 0.2f, h * 0.15f)
            lineTo(w * 0.65f, h * 0.15f)
            lineTo(w * 0.8f, h * 0.30f)
            lineTo(w * 0.8f, h * 0.85f)
            lineTo(w * 0.2f, h * 0.85f)
            close()
        }
        drawPath(docPath, color = color, style = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round))

        drawLine(color = color, start = Offset(w * 0.32f, h * 0.42f), end = Offset(w * 0.68f, h * 0.42f), strokeWidth = stroke, cap = StrokeCap.Round)
        drawLine(color = color, start = Offset(w * 0.32f, h * 0.55f), end = Offset(w * 0.68f, h * 0.55f), strokeWidth = stroke, cap = StrokeCap.Round)
        drawLine(color = color, start = Offset(w * 0.32f, h * 0.68f), end = Offset(w * 0.52f, h * 0.68f), strokeWidth = stroke, cap = StrokeCap.Round)
    }
}

@Composable
private fun HomeNavIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val stroke = 1.8.dp.toPx()
        val path = Path().apply {
            moveTo(w * 0.15f, h * 0.45f)
            lineTo(w * 0.5f, h * 0.18f)
            lineTo(w * 0.85f, h * 0.45f)
            lineTo(w * 0.85f, h * 0.85f)
            lineTo(w * 0.15f, h * 0.85f)
            close()
        }
        drawPath(path, color = color, style = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

@Composable
private fun TrackNavIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val stroke = 1.8.dp.toPx()
        drawCircle(color = color, radius = w * 0.35f, center = Offset(w * 0.5f, h * 0.5f), style = Stroke(width = stroke))
        drawLine(color = color, start = Offset(w * 0.5f, h * 0.3f), end = Offset(w * 0.5f, h * 0.5f), strokeWidth = stroke, cap = StrokeCap.Round)
        drawLine(color = color, start = Offset(w * 0.5f, h * 0.5f), end = Offset(w * 0.68f, h * 0.5f), strokeWidth = stroke, cap = StrokeCap.Round)
    }
}

@Composable
private fun SparklesIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val stroke = 1.8.dp.toPx()
        val p = Path().apply {
            moveTo(w * 0.5f, h * 0.15f)
            cubicTo(w * 0.5f, h * 0.4f, w * 0.6f, h * 0.5f, w * 0.85f, h * 0.5f)
            cubicTo(w * 0.6f, h * 0.5f, w * 0.5f, h * 0.6f, w * 0.5f, h * 0.85f)
            cubicTo(w * 0.5f, h * 0.6f, w * 0.4f, h * 0.5f, w * 0.15f, h * 0.5f)
            cubicTo(w * 0.4f, h * 0.5f, w * 0.5f, h * 0.4f, w * 0.5f, h * 0.15f)
            close()
        }
        drawPath(p, color = color, style = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

@Composable
private fun CareNavIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val stroke = 1.8.dp.toPx()
        val heartPath = Path().apply {
            moveTo(w * 0.5f, h * 0.8f)
            cubicTo(w * 0.15f, h * 0.55f, w * 0.1f, h * 0.25f, w * 0.32f, h * 0.25f)
            cubicTo(w * 0.44f, h * 0.25f, w * 0.5f, h * 0.38f, w * 0.5f, h * 0.38f)
            cubicTo(w * 0.5f, h * 0.38f, w * 0.56f, h * 0.25f, w * 0.68f, h * 0.25f)
            cubicTo(w * 0.9f, h * 0.25f, w * 0.85f, h * 0.55f, w * 0.5f, h * 0.8f)
            close()
        }
        drawPath(heartPath, color = color, style = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

@Composable
private fun UserNavIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val stroke = 1.8.dp.toPx()
        drawCircle(color = color, radius = w * 0.22f, center = Offset(w * 0.5f, h * 0.35f), style = Stroke(width = stroke))
        val bodyPath = Path().apply {
            moveTo(w * 0.2f, h * 0.85f)
            cubicTo(w * 0.25f, h * 0.65f, w * 0.4f, h * 0.60f, w * 0.5f, h * 0.60f)
            cubicTo(w * 0.6f, h * 0.60f, w * 0.75f, h * 0.65f, w * 0.8f, h * 0.85f)
        }
        drawPath(bodyPath, color = color, style = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}
