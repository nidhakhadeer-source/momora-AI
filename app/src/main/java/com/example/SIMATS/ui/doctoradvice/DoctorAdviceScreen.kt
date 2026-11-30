package com.example.SIMATS.ui.doctoradvice

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.isImeVisible
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.SIMATS.ui.components.formatErrorMessage
import com.example.SIMATS.data.model.DoctorAdviceData
import com.example.SIMATS.data.model.DoctorAdviceSymptomItem
import com.example.SIMATS.data.model.DoctorPatientMessageItem
import com.example.SIMATS.navigation.SelectedPatientHolder
import com.example.SIMATS.ui.components.formatDoctorTime
import com.example.SIMATS.ui.components.sanitizeDoctorText
import com.example.SIMATS.ui.theme.MomoraBodyMuted
import com.example.SIMATS.ui.theme.MomoraPinkCircleBg
import com.example.SIMATS.ui.theme.MomoraPurpleDark
import com.example.SIMATS.ui.theme.MomoraPurplePrimary
import com.example.SIMATS.ui.theme.MomoraPurpleText
import com.example.SIMATS.ui.theme.MomoraScreenBackground
import com.example.SIMATS.ui.theme.ThemeManager

@Composable
fun DoctorAdviceScreen(
    viewModel: DoctorAdviceViewModel,
    modifier: Modifier = Modifier,
    selectedNavIndex: Int = 3,
    onNavigateBack: () -> Unit = {},
    onNotificationClick: () -> Unit = {},
    onNavTabSelected: (Int) -> Unit = {}
) {
    val uiState by viewModel.uiState.collectAsState()
    val context = LocalContext.current

    DoctorAdviceScreenContent(
        modifier = modifier,
        uiState = uiState,
        selectedNavIndex = selectedNavIndex,
        onSubjectChanged = { s -> viewModel.onEvent(DoctorAdviceUiEvent.OnSubjectChanged(s)) },
        onAdviceTextChanged = { t -> viewModel.onEvent(DoctorAdviceUiEvent.OnAdviceTextChanged(t)) },
        onSaveCopyToggled = { c -> viewModel.onEvent(DoctorAdviceUiEvent.OnSaveCopyToggled(c)) },
        onQuoteCardClick = { viewModel.onEvent(DoctorAdviceUiEvent.OnQuoteCardClicked) },
        onDismissTimelineSheet = { viewModel.onEvent(DoctorAdviceUiEvent.OnDismissSymptomTimeline) },
        onSendAdviceClick = { viewModel.onEvent(DoctorAdviceUiEvent.OnSendAdviceClicked) },
        onOpenAttachmentClick = { msg -> viewModel.onEvent(DoctorAdviceUiEvent.OnOpenAttachment(msg, context)) },
        onTogglePlayAudioClick = { msg -> viewModel.onEvent(DoctorAdviceUiEvent.OnTogglePlayMessageAudio(msg, context)) },
        onReplyToMessageClick = { msg -> viewModel.onEvent(DoctorAdviceUiEvent.OnReplyToMessageClicked(msg)) },
        onDismissReplyClick = { viewModel.onEvent(DoctorAdviceUiEvent.OnDismissReplyToMessage) },
        onRetryClick = { viewModel.onEvent(DoctorAdviceUiEvent.OnRetryClicked) },
        onBackClick = {
            viewModel.onEvent(DoctorAdviceUiEvent.OnBackClicked)
            onNavigateBack()
        },
        onNotificationClick = {
            viewModel.onEvent(DoctorAdviceUiEvent.OnNotificationClicked)
            onNotificationClick()
        },
        onNavTabSelected = { index ->
            viewModel.onEvent(DoctorAdviceUiEvent.OnNavTabSelected(index))
            onNavTabSelected(index)
        }
    )
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DoctorAdviceScreenContent(
    modifier: Modifier = Modifier,
    uiState: DoctorAdviceUiState = DoctorAdviceUiState(
        adviceData = DoctorAdviceData(
            doctorName = "Dr Amelia Chen",
            patientName = "Maya Patel",
            patientInitials = "MP",
            gestationalAge = "24w 3d",
            dueDateText = "Due 13 Feb 2027",
            patientIdText = "P-13042",
            patientMessageTimeText = "",
            patientMessageQuote = "",
            defaultSubject = "",
            defaultAdviceText = ""
        )
    ),
    onSubjectChanged: (String) -> Unit = {},
    onAdviceTextChanged: (String) -> Unit = {},
    onSaveCopyToggled: (Boolean) -> Unit = {},
    onQuoteCardClick: () -> Unit = {},
    onDismissTimelineSheet: () -> Unit = {},
    onSendAdviceClick: () -> Unit = {},
    onOpenAttachmentClick: (DoctorPatientMessageItem) -> Unit = {},
    onTogglePlayAudioClick: (DoctorPatientMessageItem) -> Unit = {},
    onReplyToMessageClick: (DoctorPatientMessageItem) -> Unit = {},
    onDismissReplyClick: () -> Unit = {},
    onRetryClick: () -> Unit = {},
    onBackClick: () -> Unit = {},
    onNotificationClick: () -> Unit = {},
    selectedNavIndex: Int = 3,
    onNavTabSelected: (Int) -> Unit = {}
) {
    val scrollState = rememberScrollState()
    val isKeyboardOpen = WindowInsets.isImeVisible
    val data = uiState.adviceData
    val isDark = ThemeManager.isDarkTheme()
    val resolvedPatientName = data?.patientName?.takeIf { it.isNotBlank() }
        ?: uiState.patientName?.takeIf { it.isNotBlank() }
        ?: SelectedPatientHolder.selectedPatientName?.takeIf { it.isNotBlank() }
        ?: "Patient"

    val patientFirstName = resolvedPatientName.trim().split("\\s+".toRegex()).firstOrNull()?.takeIf { it.isNotBlank() } ?: resolvedPatientName

    val resolvedInitials = data?.patientInitials?.takeIf { it.isNotBlank() }
        ?: run {
            val words = resolvedPatientName.trim().split("\\s+".toRegex()).filter { it.isNotBlank() }
            if (words.size >= 2) {
                "${words[0].first().uppercaseChar()}${words[1].first().uppercaseChar()}"
            } else if (resolvedPatientName.isNotEmpty()) {
                resolvedPatientName.take(2).uppercase()
            } else {
                "PT"
            }
        }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(if (isDark) Color(0xFF141218) else MomoraScreenBackground)
            .statusBarsPadding()
            .navigationBarsPadding(),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        // 1. Top Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape)
                    .background(if (isDark) Color(0xFF28212F) else Color(0xFFF7F2FA))
                    .clickable { onBackClick() },
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "←",
                    fontSize = 22.sp,
                    fontWeight = FontWeight.Medium,
                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleText
                )
            }

            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape)
                    .background(if (isDark) Color(0xFF2E2435) else Color(0xFFFAF0F3))
                    .clickable { onNotificationClick() },
                contentAlignment = Alignment.Center
            ) {
                BellIcon(
                    color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary,
                    modifier = Modifier.size(20.dp)
                )
            }
        }

        // 2. Scrollable Body Content
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(scrollState)
                .padding(horizontal = 24.dp)
                .imePadding(),
            horizontalAlignment = Alignment.Start
        ) {
            if (uiState.isLoading && data == null) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 48.dp),
                    contentAlignment = Alignment.Center
                ) {
                    CircularProgressIndicator(color = MomoraPurplePrimary)
                }
            } else if (uiState.errorMessage != null && data == null) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(Color.White)
                        .border(1.dp, Color(0xFFF2DEDE), RoundedCornerShape(16.dp))
                        .padding(20.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = formatErrorMessage(uiState.errorMessage ?: "Failed to load advice details"),
                            fontSize = 14.sp,
                            color = Color(0xFFA94442),
                            textAlign = TextAlign.Center
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .background(MomoraPurplePrimary)
                                .clickable { onRetryClick() }
                                .padding(horizontal = 20.dp, vertical = 8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "Retry",
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White
                            )
                        }
                    }
                }
            } else {
                Text(
                    text = "Consultation & advice",
                    fontSize = 26.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                )

            Spacer(modifier = Modifier.height(16.dp))

            // Patient Summary Card
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(if (isDark) Color(0xFF1F1A24) else Color(0xFFF4ECF8))
                    .border(1.dp, if (isDark) Color(0xFF332A3B) else Color.Transparent, RoundedCornerShape(18.dp))
                    .padding(14.dp)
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
                                .size(40.dp)
                                .clip(CircleShape)
                                .background(if (isDark) Color(0xFF2E2435) else Color.White),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = resolvedInitials,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                            )
                        }

                        Spacer(modifier = Modifier.width(12.dp))

                        Column {
                            Text(
                                text = resolvedPatientName.sanitizeDoctorText(),
                                fontSize = 15.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                            )
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(
                                text = "${(data?.gestationalAge ?: "24w 3d").sanitizeDoctorText()} · ${(data?.dueDateText ?: "Due 13 Feb 2027").sanitizeDoctorText()}",
                                fontSize = 11.5.sp,
                                color = if (isDark) Color(0xFFB5ACB9) else MomoraBodyMuted
                            )
                        }
                    }

                    Text(
                        text = (data?.patientIdText ?: "P-13042").sanitizeDoctorText(),
                        fontSize = 11.5.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                    )
                }
            }

            Spacer(modifier = Modifier.height(14.dp))

            // Patient Consultation Messages & Attachments Section
            if (uiState.messages.isNotEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(if (isDark) Color(0xFF231C28) else Color(0xFFFAF7FC))
                        .border(1.dp, if (isDark) Color(0xFF382C40) else Color(0xFFEDE4F2), RoundedCornerShape(16.dp))
                        .padding(14.dp)
                ) {
                    Column {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.weight(1f)
                            ) {
                                Text(
                                    text = "PATIENT MESSAGES",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isDark) Color(0xFFB5ACB9) else MomoraBodyMuted,
                                    letterSpacing = 0.5.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(50))
                                        .background(if (isDark) Color(0xFF3B2E45) else Color(0xFFEDE3F3))
                                        .padding(horizontal = 7.dp, vertical = 2.dp)
                                ) {
                                    Text(
                                        text = "${uiState.messages.size} msgs",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary,
                                        softWrap = false
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.width(8.dp))

                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(50))
                                    .background(if (isDark) Color(0xFF33263B) else Color(0xFFF3ECF8))
                                    .clickable { onQuoteCardClick() }
                                    .padding(horizontal = 9.dp, vertical = 3.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = "Timeline ›",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary,
                                    softWrap = false
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(10.dp))

                        val messagesScrollState = rememberScrollState()
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(max = 280.dp)
                                .verticalScroll(messagesScrollState),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            uiState.messages.forEach { msg ->
                                DoctorMessageRow(
                                    message = msg,
                                    isDownloading = uiState.downloadingMessageId == msg.id,
                                    isPlayingAudio = uiState.playingMessageId == msg.id,
                                    onOpenAttachment = { onOpenAttachmentClick(msg) },
                                    onTogglePlayAudio = { onTogglePlayAudioClick(msg) },
                                    onReply = { onReplyToMessageClick(msg) },
                                    isDark = isDark
                                )
                            }
                        }
                    }
                }
            } else {
                // Patient Consultation Intro Card (Clickable to open Symptom Timeline)
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(if (isDark) Color(0xFF2B1F2C) else MomoraPinkCircleBg)
                        .border(1.dp, if (isDark) Color(0xFF452D47) else Color.Transparent, RoundedCornerShape(16.dp))
                        .clickable { onQuoteCardClick() }
                        .padding(14.dp)
                ) {
                    Column {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "PATIENT CONSULTATION",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFB5ACB9) else MomoraBodyMuted,
                                letterSpacing = 0.5.sp,
                                modifier = Modifier.weight(1f)
                            )

                            Spacer(modifier = Modifier.width(8.dp))

                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(50))
                                    .background(if (isDark) Color(0xFF33263B) else Color(0xFFF1E4F5))
                                    .clickable { onQuoteCardClick() }
                                    .padding(horizontal = 9.dp, vertical = 3.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = "Timeline ›",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary,
                                    softWrap = false
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(6.dp))

                        val displayQuote = when {
                            !data?.patientMessageQuote.isNullOrBlank() -> data?.patientMessageQuote
                            data?.recentSymptoms?.isNotEmpty() == true -> "Recent symptom: ${data.recentSymptoms.first().symptomName}"
                            else -> "No messages yet from $resolvedPatientName. Use the composer below to start a conversation or clinical advice."
                        }
                        Text(
                            text = (displayQuote ?: "").sanitizeDoctorText(),
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Medium,
                            color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                        )
                    }
                }
            }

            // Quoted Replying-To Reference Banner
            val replyingMsg = uiState.replyingToMessage
            if (replyingMsg != null) {
                Spacer(modifier = Modifier.height(12.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (isDark) Color(0xFF33243D) else Color(0xFFF3E9F8))
                        .border(1.dp, if (isDark) Color(0xFF5A416B) else Color(0xFFE2CFF0), RoundedCornerShape(12.dp))
                        .padding(horizontal = 12.dp, vertical = 10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    text = "↩ Replying to ${replyingMsg.senderName.ifBlank { "Patient" }}",
                                    fontSize = 11.5.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isDark) Color(0xFFE0C4EC) else MomoraPurplePrimary
                                )
                                if (!replyingMsg.subject.isNullOrBlank()) {
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(
                                        text = "· ${replyingMsg.subject}",
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Medium,
                                        color = if (isDark) Color(0xFFB5ACB9) else MomoraBodyMuted,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                            Spacer(modifier = Modifier.height(2.dp))
                            val snippet = when {
                                replyingMsg.messageText.isNotBlank() -> replyingMsg.messageText
                                !replyingMsg.attachmentName.isNullOrBlank() -> "[Attachment: ${replyingMsg.attachmentName}]"
                                else -> "Message #${replyingMsg.id}"
                            }
                            Text(
                                text = "\"${snippet.take(90)}${if (snippet.length > 90) "..." else ""}\"",
                                fontSize = 11.5.sp,
                                color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }

                        Spacer(modifier = Modifier.width(8.dp))

                        // Dismiss Reply Button (✕)
                        Box(
                            modifier = Modifier
                                .size(24.dp)
                                .clip(CircleShape)
                                .background(if (isDark) Color(0xFF4A3459) else Color(0xFFE5D5EE))
                                .clickable { onDismissReplyClick() },
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "✕",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFE0C4EC) else MomoraPurplePrimary
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(14.dp))

            // Composer Title
            Text(
                text = if (replyingMsg != null) "Reply to $patientFirstName" else "Clinical Advice & Consultation",
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
                color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
            )

            Spacer(modifier = Modifier.height(8.dp))

            // Subject Input Field (Optional for general replies)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Subject",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                )
                Text(
                    text = "(Optional)",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Normal,
                    color = if (isDark) Color(0xFF9E92A6) else MomoraBodyMuted
                )
            }

            Spacer(modifier = Modifier.height(6.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(if (isDark) Color(0xFF1F1A24) else Color.White)
                    .border(1.dp, if (isDark) Color(0xFF332A3B) else Color(0xFFEFE8F4), RoundedCornerShape(14.dp))
                    .padding(horizontal = 14.dp, vertical = 12.dp)
            ) {
                if (uiState.subjectText.isEmpty()) {
                    Text(
                        text = "e.g. Follow-up guidance (Optional)",
                        fontSize = 13.sp,
                        color = if (isDark) Color(0xFF63566D) else Color(0xFFAAA0B2)
                    )
                }
                BasicTextField(
                    value = uiState.subjectText,
                    onValueChange = onSubjectChanged,
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text),
                    textStyle = TextStyle(
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Medium,
                        color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
            }

            Spacer(modifier = Modifier.height(14.dp))

            // Your Advice Input Area
            Text(
                text = if (replyingMsg != null) "Your reply" else "Your advice",
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
            )

            Spacer(modifier = Modifier.height(6.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(if (isDark) Color(0xFF1F1A24) else Color.White)
                    .border(1.dp, if (isDark) Color(0xFF332A3B) else Color(0xFFEFE8F4), RoundedCornerShape(16.dp))
                    .padding(14.dp)
            ) {
                if (uiState.adviceText.isEmpty()) {
                    Text(
                        text = if (replyingMsg != null) "Type your response to $patientFirstName..." else "Write clear medical advice and guidance for $patientFirstName...",
                        fontSize = 12.5.sp,
                        lineHeight = 17.sp,
                        color = if (isDark) Color(0xFF63566D) else Color(0xFFAAA0B2)
                    )
                }
                BasicTextField(
                    value = uiState.adviceText,
                    onValueChange = onAdviceTextChanged,
                    singleLine = false,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text),
                    textStyle = TextStyle(
                        fontSize = 12.5.sp,
                        lineHeight = 17.sp,
                        color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                    ),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(115.dp)
                )
            }

            Spacer(modifier = Modifier.height(14.dp))

            // Save Copy Checkbox Row
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onSaveCopyToggled(!uiState.isSaveCopyChecked) }
            ) {
                Box(
                    modifier = Modifier
                        .size(18.dp)
                        .clip(RoundedCornerShape(4.dp))
                        .background(if (uiState.isSaveCopyChecked) (if (isDark) Color(0xFF9370A3) else MomoraPurplePrimary) else Color.Transparent)
                        .border(
                            1.dp,
                            if (uiState.isSaveCopyChecked) (if (isDark) Color(0xFF9370A3) else MomoraPurplePrimary) else (if (isDark) Color(0xFF6B5F73) else Color(0xFF8C7F92)),
                            RoundedCornerShape(4.dp)
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    if (uiState.isSaveCopyChecked) {
                        Text(
                            text = "✓",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }

                Spacer(modifier = Modifier.width(10.dp))

                Text(
                    text = "Save a copy in ${patientFirstName}'s consultation record.",
                    fontSize = 12.sp,
                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                )
            }

            Spacer(modifier = Modifier.height(16.dp))

            // Send advice / reply Primary Button
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
                    .clip(RoundedCornerShape(50))
                    .background(if (isDark) Color(0xFF9370A3) else MomoraPurplePrimary)
                    .clickable { if (!uiState.isSending) onSendAdviceClick() },
                contentAlignment = Alignment.Center
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (uiState.isSending) "Sending..." else if (uiState.isSentSuccess) "Sent ✓" else if (replyingMsg != null) "Send Reply" else "Send Advice Securely",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "🚀",
                        fontSize = 15.sp
                    )
                }
            }

            if (uiState.sendErrorMessage != null) {
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = uiState.sendErrorMessage,
                    fontSize = 12.sp,
                    color = Color(0xFFA94442),
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            if (uiState.errorMessage != null && data != null) {
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = formatErrorMessage(uiState.errorMessage ?: "Failed to send advice"),
                    fontSize = 12.sp,
                    color = Color(0xFFA94442),
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth()
                )
            }
            }

            Spacer(modifier = Modifier.height(16.dp))
        }

        // 3. Doctor Bottom Navigation Bar (4 Doctor Tabs, hidden when typing)
        if (!isKeyboardOpen) {
            DoctorBottomNavBar(
                selectedIndex = selectedNavIndex,
                onTabSelected = onNavTabSelected
            )
        }
    }

    if (uiState.isSymptomTimelineSheetOpen) {
        SymptomTimelineBottomSheet(
            patientName = resolvedPatientName,
            gestationalAge = data?.gestationalAge ?: "",
            symptoms = data?.recentSymptoms ?: emptyList(),
            onDismiss = onDismissTimelineSheet
        )
    }
}

/**
 * Doctor Bottom Navigation Bar.
 */
@Composable
private fun DoctorBottomNavBar(
    selectedIndex: Int,
    onTabSelected: (Int) -> Unit
) {
    val isDark = ThemeManager.isDarkTheme()
    val navSurface = if (isDark) Color(0xFF1E1A22) else Color.White
    val navBorder = if (isDark) Color(0xFF2E2633) else Color(0xFFEFE8F2)
    val indicatorColor = if (isDark) Color(0xFF483D4F) else Color(0xFFDFD5E3)
    val activeNavColor = if (isDark) Color(0xFFE0C4E7) else Color(0xFF6E4F76)
    val inactiveNavColor = if (isDark) Color(0xFF8D8392) else Color(0xFF8E8394)

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .shadow(elevation = 8.dp, shape = RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp))
            .clip(RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp))
            .background(navSurface)
            .border(1.dp, navBorder, RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp))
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
                icon = { HomeNavIcon(color = if (selectedIndex == 0) activeNavColor else inactiveNavColor, modifier = Modifier.size(22.dp)) }
            )
            NavTabItem(
                label = "Patients",
                isSelected = selectedIndex == 1,
                onClick = { onTabSelected(1) },
                icon = { PeopleNavIcon(color = if (selectedIndex == 1) activeNavColor else inactiveNavColor, modifier = Modifier.size(22.dp)) }
            )
            NavTabItem(
                label = "Schedule",
                isSelected = selectedIndex == 2,
                onClick = { onTabSelected(2) },
                icon = { CalendarNavIcon(color = if (selectedIndex == 2) activeNavColor else inactiveNavColor, modifier = Modifier.size(22.dp)) }
            )
            NavTabItem(
                label = "Advice",
                isSelected = selectedIndex == 3,
                onClick = { onTabSelected(3) },
                icon = { ChatNavIcon(color = if (selectedIndex == 3) activeNavColor else inactiveNavColor, modifier = Modifier.size(22.dp)) }
            )
        }

        Spacer(modifier = Modifier.height(4.dp))

        Box(
            modifier = Modifier
                .align(Alignment.CenterHorizontally)
                .width(134.dp)
                .height(4.dp)
                .clip(RoundedCornerShape(50))
                .background(indicatorColor)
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
    val isDark = ThemeManager.isDarkTheme()
    val activeBg = if (isDark) Color(0xFF35263B) else Color(0xFFF1E7F5)
    val activeColor = if (isDark) Color(0xFFD4B3DC) else Color(0xFF5A3D63)
    val inactiveColor = if (isDark) Color(0xFF8D8392) else Color(0xFF8E8394)

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier
            .clickable { onClick() }
            .padding(horizontal = 4.dp, vertical = 2.dp)
    ) {
        Box(
            modifier = Modifier
                .clip(RoundedCornerShape(16.dp))
                .background(if (isSelected) activeBg else Color.Transparent)
                .padding(horizontal = 14.dp, vertical = 5.dp),
            contentAlignment = Alignment.Center
        ) {
            icon()
        }

        Spacer(modifier = Modifier.height(2.dp))

        Text(
            text = label,
            fontSize = 11.sp,
            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
            color = if (isSelected) activeColor else inactiveColor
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
private fun ShieldIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 1.8.dp.toPx()

        val shieldPath = Path().apply {
            moveTo(w * 0.50f, h * 0.12f)
            lineTo(w * 0.85f, h * 0.28f)
            cubicTo(w * 0.85f, h * 0.60f, w * 0.65f, h * 0.85f, w * 0.50f, h * 0.90f)
            cubicTo(w * 0.35f, h * 0.85f, w * 0.15f, h * 0.60f, w * 0.15f, h * 0.28f)
            close()
        }

        drawPath(shieldPath, color = color, style = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round))

        val checkPath = Path().apply {
            moveTo(w * 0.38f, h * 0.50f)
            lineTo(w * 0.48f, h * 0.60f)
            lineTo(w * 0.64f, h * 0.40f)
        }
        drawPath(checkPath, color = color, style = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

@Composable
private fun HomeNavIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 1.8.dp.toPx()

        val housePath = Path().apply {
            moveTo(w * 0.20f, h * 0.80f)
            lineTo(w * 0.20f, h * 0.45f)
            lineTo(w * 0.50f, h * 0.20f)
            lineTo(w * 0.80f, h * 0.45f)
            lineTo(w * 0.80f, h * 0.80f)
            close()
        }
        drawPath(housePath, color = color, style = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

@Composable
private fun PeopleNavIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 1.8.dp.toPx()

        drawCircle(color = color, radius = w * 0.18f, center = Offset(w * 0.50f, h * 0.32f), style = Stroke(width = strokeWidth))
        val bodyPath = Path().apply {
            moveTo(w * 0.20f, h * 0.80f)
            cubicTo(w * 0.30f, h * 0.58f, w * 0.70f, h * 0.58f, w * 0.80f, h * 0.80f)
        }
        drawPath(bodyPath, color = color, style = Stroke(width = strokeWidth, cap = StrokeCap.Round))
    }
}

@Composable
private fun CalendarNavIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 1.8.dp.toPx()

        drawRect(color = color, style = Stroke(width = strokeWidth))
        drawLine(color = color, start = Offset(0f, h * 0.35f), end = Offset(w, h * 0.35f), strokeWidth = strokeWidth)
    }
}

@Composable
private fun ChatNavIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 1.8.dp.toPx()

        val chatPath = Path().apply {
            moveTo(w * 0.18f, h * 0.25f)
            lineTo(w * 0.82f, h * 0.25f)
            lineTo(w * 0.82f, h * 0.65f)
            lineTo(w * 0.45f, h * 0.65f)
            lineTo(w * 0.25f, h * 0.82f)
            lineTo(w * 0.25f, h * 0.65f)
            lineTo(w * 0.18f, h * 0.65f)
            close()
        }
        drawPath(chatPath, color = color, style = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

@Preview(showBackground = true, widthDp = 360, heightDp = 760)
@Composable
fun DoctorAdviceScreenPreview() {
    DoctorAdviceScreenContent()
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SymptomTimelineBottomSheet(
    patientName: String,
    gestationalAge: String,
    symptoms: List<DoctorAdviceSymptomItem>,
    onDismiss: () -> Unit
) {
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = Color.White,
        shape = RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "Symptom Timeline",
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        color = MomoraPurpleDark
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = if (gestationalAge.isNotBlank()) "$patientName · $gestationalAge" else patientName,
                        fontSize = 12.sp,
                        color = MomoraBodyMuted
                    )
                }

                Box(
                    modifier = Modifier
                        .size(32.dp)
                        .clip(CircleShape)
                        .background(Color(0xFFF4ECF8))
                        .clickable { onDismiss() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "✕",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        color = MomoraPurpleDark
                    )
                }
            }

            Spacer(modifier = Modifier.height(18.dp))

            if (symptoms.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(Color(0xFFF4ECF8))
                        .padding(24.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = "No Symptoms Logged",
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                            color = MomoraPurpleDark
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "The patient has not logged any symptoms yet.",
                            fontSize = 12.5.sp,
                            color = MomoraBodyMuted,
                            textAlign = TextAlign.Center
                        )
                    }
                }
            } else {
                Column(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.verticalScroll(rememberScrollState())
                ) {
                    symptoms.forEach { item ->
                        TimelineSymptomCard(item = item)
                    }
                }
            }
        }
    }
}

@Composable
private fun TimelineSymptomCard(item: DoctorAdviceSymptomItem) {
    val (badgeBg, badgeText) = when (item.severity.uppercase()) {
        "SEVERE" -> Color(0xFFFFEBEE) to Color(0xFFC62828)
        "MODERATE" -> Color(0xFFFFF3E0) to Color(0xFFE65100)
        else -> Color(0xFFE8F5E9) to Color(0xFF2E7D32)
    }

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(Color.White)
            .border(1.dp, Color(0xFFEFE8F4), RoundedCornerShape(14.dp))
            .padding(14.dp)
    ) {
        Column {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                val rawTime = item.timestampFormatted.takeIf { it.isNotBlank() } ?: item.createdAt
                Text(
                    text = rawTime.sanitizeDoctorText(),
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = MomoraBodyMuted
                )

                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(badgeBg)
                        .padding(horizontal = 8.dp, vertical = 2.dp)
                ) {
                    Text(
                        text = item.severity.uppercase(),
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        color = badgeText
                    )
                }
            }

            Spacer(modifier = Modifier.height(6.dp))

            Text(
                text = item.symptomName.sanitizeDoctorText(),
                fontSize = 14.5.sp,
                fontWeight = FontWeight.Bold,
                color = MomoraPurpleDark
            )

            Spacer(modifier = Modifier.height(4.dp))

            val details = buildList {
                if (item.startedText.isNotBlank()) add("Started: ${item.startedText.sanitizeDoctorText()}")
                if (item.durationText.isNotBlank()) add("Duration: ${item.durationText.sanitizeDoctorText()}")
            }.joinToString(" · ")

            if (details.isNotBlank()) {
                Text(
                    text = details,
                    fontSize = 11.5.sp,
                    color = MomoraBodyMuted
                )
            }

            if (!item.aiGuidance.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(8.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .background(Color(0xFFF4ECF8))
                        .padding(8.dp)
                ) {
                    Text(
                        text = "AI Guidance: ${item.aiGuidance.sanitizeDoctorText()}",
                        fontSize = 11.sp,
                        lineHeight = 14.sp,
                        color = MomoraPurpleDark
                    )
                }
            }
        }
    }
}

@Composable
private fun DoctorMessageRow(
    message: DoctorPatientMessageItem,
    isDownloading: Boolean,
    isPlayingAudio: Boolean,
    onOpenAttachment: () -> Unit,
    onTogglePlayAudio: () -> Unit,
    onReply: () -> Unit,
    isDark: Boolean
) {
    val isPatient = message.senderRole == "patient"
    val isAudio = message.attachmentType.equals("audio", ignoreCase = true) || message.attachmentName?.endsWith(".m4a", ignoreCase = true) == true
    val isPdf = message.attachmentType.equals("pdf", ignoreCase = true) || message.attachmentName?.endsWith(".pdf", ignoreCase = true) == true

    Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = if (isPatient) Alignment.Start else Alignment.End
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(horizontal = 4.dp, vertical = 2.dp)
        ) {
            Text(
                text = if (isPatient) (message.senderName.takeIf { it.isNotBlank() } ?: "Patient") else "You (Doctor)",
                fontSize = 10.5.sp,
                fontWeight = FontWeight.Bold,
                color = if (isPatient) (if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary) else (if (isDark) Color(0xFFB5ACB9) else MomoraBodyMuted)
            )
            Spacer(modifier = Modifier.width(6.dp))
            val timeDisplay = message.timeFormatted.ifBlank { message.dateFormatted }
            if (timeDisplay.isNotBlank()) {
                Text(
                    text = timeDisplay,
                    fontSize = 10.sp,
                    color = if (isDark) Color(0xFF7E7585) else MomoraBodyMuted
                )
            }
        }

        Box(
            modifier = Modifier
                .widthIn(max = 300.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(
                    if (isPatient) {
                        if (isDark) Color(0xFF2C2232) else Color.White
                    } else {
                        if (isDark) Color(0xFF382A40) else Color(0xFFF2EAF7)
                    }
                )
                .border(
                    1.dp,
                    if (isDark) Color(0xFF42344D) else Color(0xFFE8DEF0),
                    RoundedCornerShape(12.dp)
                )
                .padding(horizontal = 12.dp, vertical = 8.dp)
        ) {
            Column {
                if (!message.replyToText.isNullOrBlank()) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(6.dp))
                            .background(if (isDark) Color(0xFF221A28) else Color(0xFFF3ECF8))
                            .border(1.dp, if (isDark) Color(0xFF453352) else Color(0xFFE4D5EE), RoundedCornerShape(6.dp))
                            .padding(horizontal = 8.dp, vertical = 6.dp)
                    ) {
                        Column {
                            Text(
                                text = "↩ ${message.replyToSender?.takeIf { it.isNotBlank() } ?: "Quoted Message"}",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                            )
                            Text(
                                text = message.replyToText.sanitizeDoctorText(),
                                fontSize = 10.5.sp,
                                color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(6.dp))
                }

                if (!message.subject.isNullOrBlank()) {
                    Text(
                        text = message.subject.sanitizeDoctorText(),
                        fontSize = 11.5.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                }

                if (message.messageText.isNotBlank()) {
                    Text(
                        text = message.messageText.sanitizeDoctorText(),
                        fontSize = 12.5.sp,
                        color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark,
                        lineHeight = 16.sp
                    )
                }

                // If message has attachment (Audio or Document/Image)
                if (!message.attachmentName.isNullOrBlank() || !message.attachmentPath.isNullOrBlank()) {
                    if (message.messageText.isNotBlank()) {
                        Spacer(modifier = Modifier.height(6.dp))
                    }
                    if (isAudio) {
                        // Playable Voice Note Card
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (isDark) Color(0xFF1E1724) else Color(0xFFFBF8FD))
                                .border(1.dp, if (isDark) Color(0xFF4B3958) else Color(0xFFDFD1EA), RoundedCornerShape(8.dp))
                                .clickable { onTogglePlayAudio() }
                                .padding(8.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(32.dp)
                                        .clip(CircleShape)
                                        .background(if (isDark) Color(0xFF4A3756) else MomoraPurplePrimary),
                                    contentAlignment = Alignment.Center
                                ) {
                                    if (isDownloading) {
                                        CircularProgressIndicator(
                                            modifier = Modifier.size(16.dp),
                                            strokeWidth = 2.dp,
                                            color = Color.White
                                        )
                                    } else if (isPlayingAudio) {
                                        Text(
                                            text = "❚❚",
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = Color.White
                                        )
                                    } else {
                                        Text(
                                            text = "▶",
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = Color.White
                                        )
                                    }
                                }
                                Spacer(modifier = Modifier.width(8.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = if (isPlayingAudio) "Playing voice note..." else (message.attachmentName ?: "Voice Note"),
                                        fontSize = 11.5.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = if (isPlayingAudio) "Tap to pause" else "Tap to listen to voice message",
                                        fontSize = 9.5.sp,
                                        color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                                    )
                                }
                            }
                        }
                    } else {
                        // File / Report Attachment Card
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (isDark) Color(0xFF1E1724) else Color(0xFFFBF8FD))
                                .border(1.dp, if (isDark) Color(0xFF4B3958) else Color(0xFFDFD1EA), RoundedCornerShape(8.dp))
                                .clickable { onOpenAttachment() }
                                .padding(8.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(28.dp)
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
                                Spacer(modifier = Modifier.width(8.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = message.attachmentName ?: "Attachment",
                                        fontSize = 11.5.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = "Tap to view/open securely",
                                        fontSize = 9.5.sp,
                                        color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                                    )
                                }
                                if (isDownloading) {
                                    CircularProgressIndicator(
                                        modifier = Modifier.size(16.dp),
                                        strokeWidth = 2.dp,
                                        color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                                    )
                                } else {
                                    Text(
                                        text = "↗",
                                        fontSize = 14.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        if (isPatient) {
            Spacer(modifier = Modifier.height(2.dp))
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .clip(RoundedCornerShape(4.dp))
                    .clickable { onReply() }
                    .padding(horizontal = 6.dp, vertical = 2.dp)
            ) {
                Text(
                    text = "↩ Reply",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                )
            }
        }
    }
}
