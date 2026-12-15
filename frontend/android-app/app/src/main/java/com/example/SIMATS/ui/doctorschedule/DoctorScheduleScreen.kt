package com.example.SIMATS.ui.doctorschedule

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.widget.Toast
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.SIMATS.ui.components.formatErrorMessage
import com.example.SIMATS.data.model.DoctorCompactAppointment
import com.example.SIMATS.data.model.DoctorMainAppointment
import com.example.SIMATS.data.model.DoctorScheduleData
import com.example.SIMATS.data.repository.NotificationStateManager
import com.example.SIMATS.navigation.SelectedPatientHolder
import com.example.SIMATS.ui.components.formatDoctorTime
import com.example.SIMATS.ui.components.sanitizeDoctorText
import com.example.SIMATS.ui.theme.MomoraBodyMuted
import com.example.SIMATS.ui.theme.MomoraMintBadgeBg
import com.example.SIMATS.ui.theme.MomoraMintBadgeText
import com.example.SIMATS.ui.theme.MomoraPurpleDark
import com.example.SIMATS.ui.theme.MomoraPurplePrimary
import com.example.SIMATS.ui.theme.MomoraPurpleText
import com.example.SIMATS.ui.theme.MomoraScreenBackground
import com.example.SIMATS.ui.theme.ThemeManager
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

@Composable
fun DoctorScheduleScreen(
    viewModel: DoctorScheduleViewModel,
    modifier: Modifier = Modifier,
    selectedNavIndex: Int = 2,
    onNavigateBack: () -> Unit = {},
    onViewRecordClick: () -> Unit = {},
    onPatientClick: (String, String) -> Unit = { _, _ -> onViewRecordClick() },
    onManageAvailabilityClick: () -> Unit = {},
    onNotificationClick: () -> Unit = {},
    onNavTabSelected: (Int) -> Unit = {}
) {
    val uiState by viewModel.uiState.collectAsState()
    val context = LocalContext.current

    // Show toast on reschedule message
    LaunchedEffect(uiState.rescheduleSuccessMessage) {
        uiState.rescheduleSuccessMessage?.let { msg ->
            Toast.makeText(context, msg, Toast.LENGTH_SHORT).show()
            viewModel.onEvent(DoctorScheduleUiEvent.OnClearRescheduleMessage)
        }
    }

    val showCalendarPicker = {
        val calendar = Calendar.getInstance()
        val currDate = uiState.selectedDate ?: uiState.scheduleData?.selectedDate
        if (!currDate.isNullOrBlank()) {
            try {
                val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.ENGLISH)
                sdf.parse(currDate)?.let { calendar.time = it }
            } catch (_: Exception) {}
        }
        val datePickerDialog = DatePickerDialog(
            context,
            { _, year, month, dayOfMonth ->
                val chosenDate = String.format(Locale.US, "%04d-%02d-%02d", year, month + 1, dayOfMonth)
                viewModel.onEvent(DoctorScheduleUiEvent.OnDateSelected(chosenDate))
            },
            calendar.get(Calendar.YEAR),
            calendar.get(Calendar.MONTH),
            calendar.get(Calendar.DAY_OF_MONTH)
        )
        datePickerDialog.datePicker.minDate = System.currentTimeMillis() - 1000
        datePickerDialog.show()
    }

    val showReschedulePicker = {
        val data = uiState.scheduleData
        val mainAppt = data?.mainAppointment
        val apptId = mainAppt?.id?.toIntOrNull()
            ?: data?.appointments?.firstOrNull()?.id?.toIntOrNull()

        if (apptId == null || mainAppt == null || mainAppt.patientName == "No appointments" || mainAppt.patientName.isBlank()) {
            Toast.makeText(context, "No appointment available to reschedule", Toast.LENGTH_SHORT).show()
        } else {
            val calendar = Calendar.getInstance()
            val currDate = uiState.selectedDate ?: data.selectedDate
            if (!currDate.isNullOrBlank()) {
                try {
                    val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.ENGLISH)
                    sdf.parse(currDate)?.let { calendar.time = it }
                } catch (_: Exception) {}
            }

            val datePickerDialog = DatePickerDialog(
                context,
                { _, year, month, dayOfMonth ->
                    val chosenDate = String.format(Locale.US, "%04d-%02d-%02d", year, month + 1, dayOfMonth)

                    // After picking date, open TimePickerDialog
                    val timePickerDialog = TimePickerDialog(
                        context,
                        { _, hourOfDay, minute ->
                            val chosenTime = String.format(Locale.US, "%02d:%02d", hourOfDay, minute)
                            Toast.makeText(
                                context,
                                "Rescheduling to $chosenDate at $chosenTime...",
                                Toast.LENGTH_SHORT
                            ).show()
                            viewModel.onEvent(
                                DoctorScheduleUiEvent.OnRescheduleAppointment(
                                    appointmentId = apptId,
                                    newDate = chosenDate,
                                    newTime = chosenTime
                                )
                            )
                        },
                        10,
                        30,
                        true
                    )
                    timePickerDialog.show()
                },
                calendar.get(Calendar.YEAR),
                calendar.get(Calendar.MONTH),
                calendar.get(Calendar.DAY_OF_MONTH)
            )
            // Disallow past dates
            datePickerDialog.datePicker.minDate = System.currentTimeMillis() - 1000
            datePickerDialog.show()
        }
    }

    var showCancelDialog by remember { mutableStateOf(false) }

    DoctorScheduleScreenContent(
        modifier = modifier,
        uiState = uiState,
        onDateTabSelected = { index -> viewModel.onEvent(DoctorScheduleUiEvent.OnDateTabSelected(index)) },
        onRescheduleClick = { showReschedulePicker() },
        onConfirmAppointmentClick = {
            val data = uiState.scheduleData
            val apptId = data?.mainAppointment?.id?.toIntOrNull()
                ?: data?.appointments?.firstOrNull()?.id?.toIntOrNull()
            if (apptId != null) {
                viewModel.onEvent(DoctorScheduleUiEvent.OnConfirmAppointment(apptId))
            }
        },
        onCancelAppointmentClick = {
            val data = uiState.scheduleData
            val mainAppt = data?.mainAppointment
            val apptId = mainAppt?.id?.toIntOrNull()
                ?: data?.appointments?.firstOrNull()?.id?.toIntOrNull()
            if (apptId == null || mainAppt == null || mainAppt.patientName == "No appointments" || mainAppt.patientName.isBlank()) {
                Toast.makeText(context, "No appointment available to cancel", Toast.LENGTH_SHORT).show()
            } else {
                showCancelDialog = true
            }
        },
        onPatientClick = { patientId, patientName ->
            val resolvedId = viewModel.resolvePatientId(patientName, null, patientId)
            SelectedPatientHolder.selectedPatientId = resolvedId
            SelectedPatientHolder.selectedPatientName = patientName
            viewModel.onEvent(DoctorScheduleUiEvent.OnPatientClicked(resolvedId, patientName))
            onPatientClick(resolvedId, patientName)
        },
        onViewRecordClick = {
            val data = uiState.scheduleData
            val mainAppt = data?.mainAppointment
            val pName = mainAppt?.patientName?.takeIf { it.isNotBlank() && it != "No appointments" }
                ?: SelectedPatientHolder.selectedPatientName
                ?: "Patient"
            val resolvedId = viewModel.resolvePatientId(pName, mainAppt?.patientIdText, SelectedPatientHolder.selectedPatientId)
            SelectedPatientHolder.selectedPatientId = resolvedId
            SelectedPatientHolder.selectedPatientName = pName
            viewModel.onEvent(DoctorScheduleUiEvent.OnPatientClicked(resolvedId, pName))
            onPatientClick(resolvedId, pName)
        },
        onManageAvailabilityClick = {
            viewModel.onEvent(DoctorScheduleUiEvent.OnManageAvailabilityClicked)
            onManageAvailabilityClick()
        },
        onCalendarClick = { showCalendarPicker() },
        onRetryClick = { viewModel.onEvent(DoctorScheduleUiEvent.OnRetryClicked) },
        onBackClick = {
            viewModel.onEvent(DoctorScheduleUiEvent.OnBackClicked)
            onNavigateBack()
        },
        onNotificationClick = {
            viewModel.onEvent(DoctorScheduleUiEvent.OnNotificationClicked)
            onNotificationClick()
        },
        onNavTabSelected = { index ->
            viewModel.onEvent(DoctorScheduleUiEvent.OnNavTabSelected(index))
            onNavTabSelected(index)
        },
        selectedNavIndex = selectedNavIndex
    )

    if (showCancelDialog) {
        val data = uiState.scheduleData
        val mainAppt = data?.mainAppointment
        val apptId = mainAppt?.id?.toIntOrNull()
            ?: data?.appointments?.firstOrNull()?.id?.toIntOrNull()
        AlertDialog(
            onDismissRequest = { showCancelDialog = false },
            title = { Text("Cancel Appointment?", fontWeight = FontWeight.Bold) },
            text = { Text("This will cancel the appointment with ${mainAppt?.patientName ?: "the patient"} and notify them.") },
            confirmButton = {
                TextButton(onClick = {
                    showCancelDialog = false
                    if (apptId != null) {
                        viewModel.onEvent(DoctorScheduleUiEvent.OnCancelAppointment(apptId))
                    }
                }) {
                    Text("Cancel Visit", color = Color(0xFFB71C1C), fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showCancelDialog = false }) {
                    Text("Keep")
                }
            }
        )
    }
}

@Composable
fun DoctorScheduleScreenContent(
    modifier: Modifier = Modifier,
    uiState: DoctorScheduleUiState = DoctorScheduleUiState(
        scheduleData = DoctorScheduleData(
            doctorName = "Dr Amelia Chen",
            dateText = "Monday, 23 Nov 2026",
            dateTabs = run {
                val cal = Calendar.getInstance()
                val sdf = SimpleDateFormat("dd MMM", Locale.ENGLISH)
                (0..6).map {
                    val c = (cal.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, it) }
                    sdf.format(c.time)
                }
            },
            mainAppointment = DoctorMainAppointment(
                id = "1",
                timeRange = "10:30–11:00",
                statusText = "Confirmed",
                patientName = "Maya Patel",
                patientSubtitle = "24w 3d · Patient P-13042",
                patientIdText = "P-13042",
                notesText = "Routine antenatal check · In person, Willow Maternity Clinic · Room 3."
            ),
            otherAppointments = listOf(
                DoctorCompactAppointment(
                    id = "1",
                    patientName = "Laila Ahmed",
                    timeText = "09:00",
                    visitTypeAndMode = "Routine antenatal · In person",
                    statusText = "Confirmed",
                    isVideo = false
                ),
                DoctorCompactAppointment(
                    id = "2",
                    patientName = "Emma Wilson",
                    timeText = "14:00",
                    visitTypeAndMode = "Follow-up · Video visit",
                    statusText = "Confirmed",
                    isVideo = true
                )
            ),
            totalVisitsCount = 3,
            visitsSummaryNote = "Today, 27 Oct · 6 visits; 2 completed, 4 upcoming. Next: Nora Williams at 11:30."
        )
    ),
    selectedNavIndex: Int = 2,
    onDateTabSelected: (Int) -> Unit = {},
    onRescheduleClick: () -> Unit = {},
    onConfirmAppointmentClick: () -> Unit = {},
    onCancelAppointmentClick: () -> Unit = {},
    onPatientClick: (String, String) -> Unit = { _, _ -> },
    onViewRecordClick: () -> Unit = {},
    onManageAvailabilityClick: () -> Unit = {},
    onCalendarClick: () -> Unit = {},
    onRetryClick: () -> Unit = {},
    onBackClick: () -> Unit = {},
    onNotificationClick: () -> Unit = {},
    onNavTabSelected: (Int) -> Unit = {}
) {
    val scrollState = rememberScrollState()
    val data = uiState.scheduleData
    val isDark = ThemeManager.isDarkTheme()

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
                .padding(horizontal = 20.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .shadow(elevation = 1.dp, shape = CircleShape)
                    .clip(CircleShape)
                    .background(if (isDark) Color(0xFF28212F) else Color(0xFFF7F2FA))
                    .clickable { onBackClick() },
                contentAlignment = Alignment.Center
            ) {
                BackArrowIcon(
                    color = if (isDark) Color(0xFFEDE7EF) else Color(0xFF5A3D63),
                    modifier = Modifier.size(18.dp)
                )
            }

            val unreadCount by NotificationStateManager.unreadCount.collectAsState()
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .shadow(elevation = 1.dp, shape = CircleShape)
                    .clip(CircleShape)
                    .background(if (isDark) Color(0xFF2E2435) else Color(0xFFFAF0F3))
                    .clickable { onNotificationClick() },
                contentAlignment = Alignment.Center
            ) {
                BellIcon(
                    color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76),
                    modifier = Modifier.size(19.dp)
                )
                if (unreadCount > 0) {
                    Box(
                        modifier = Modifier
                            .align(Alignment.TopEnd)
                            .padding(top = 8.dp, end = 8.dp)
                            .size(7.dp)
                            .clip(CircleShape)
                            .background(Color(0xFFE53935))
                    )
                }
            }
        }

        // 2. Scrollable Body Content
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(scrollState)
                .padding(horizontal = 20.dp),
            horizontalAlignment = Alignment.Start
        ) {
            // Full-screen Loading state
            if (uiState.isLoading && data == null) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 64.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator(color = Color(0xFF6E4F76))
                        Spacer(modifier = Modifier.height(16.dp))
                        Text(
                            text = "Loading schedule...",
                            fontSize = 14.sp,
                            color = MomoraBodyMuted
                        )
                    }
                }
            } else if (uiState.errorMessage != null && data == null) {
                // Full-screen Error state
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
                            text = formatErrorMessage(uiState.errorMessage ?: "Failed to load schedule"),
                            fontSize = 14.sp,
                            color = Color(0xFFA94442),
                            textAlign = TextAlign.Center
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .background(Color(0xFF6E4F76))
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
                    text = "Your appointment book",
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) Color(0xFFEDE7EF) else Color(0xFF3E2D44)
                )

                Spacer(modifier = Modifier.height(4.dp))

                val rawDoc = data?.doctorName?.takeIf { it.isNotBlank() } ?: "Dr Amelia Chen"
                val formattedDoc = if (rawDoc.startsWith("Dr", ignoreCase = true)) rawDoc else "Dr $rawDoc"

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = formattedDoc.sanitizeDoctorText(),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Medium,
                        color = if (isDark) Color(0xFFB5ACB9) else Color(0xFF756779)
                    )
                    Text(
                        text = "•",
                        fontSize = 12.sp,
                        color = if (isDark) Color(0xFFB5ACB9) else Color(0xFF756779)
                    )
                    Text(
                        text = "Clinic local time",
                        fontSize = 12.sp,
                        color = if (isDark) Color(0xFFB5ACB9) else Color(0xFF756779)
                    )
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Date Tabs (Horizontally Scrollable Strip - starting from today)
                val defaultTabs = remember {
                    val cal = Calendar.getInstance()
                    val sdf = SimpleDateFormat("dd MMM", Locale.ENGLISH)
                    (0..14).map {
                        val c = (cal.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, it) }
                        sdf.format(c.time)
                    }
                }
                val tabs = data?.dateTabs?.takeIf { it.isNotEmpty() } ?: defaultTabs
                val scrollStateDates = rememberScrollState()

                LaunchedEffect(uiState.selectedDateTabIndex) {
                    if (tabs.isNotEmpty() && uiState.selectedDateTabIndex in tabs.indices) {
                        val targetScroll = (uiState.selectedDateTabIndex * 62 - 100).coerceAtLeast(0)
                        scrollStateDates.animateScrollTo(targetScroll)
                    }
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(scrollStateDates)
                        .padding(vertical = 4.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    tabs.forEachIndexed { index, label ->
                        val isSelected = uiState.selectedDateTabIndex == index
                        val (dayOfWeek, dayNum, monthName) = formatTabComponents(label, uiState.selectedDate ?: data?.selectedDate)

                        Box(
                            modifier = Modifier
                                .width(54.dp)
                                .height(68.dp)
                                .shadow(
                                    elevation = if (isSelected) 3.dp else 1.dp,
                                    shape = RoundedCornerShape(16.dp)
                                )
                                .clip(RoundedCornerShape(16.dp))
                                .background(if (isSelected) (if (isDark) Color(0xFF4A2F56) else Color(0xFF6E4F76)) else (if (isDark) Color(0xFF1F1A24) else Color.White))
                                .border(
                                    1.dp,
                                    if (isSelected) (if (isDark) Color(0xFF7D508F) else Color(0xFF5A3D63)) else (if (isDark) Color(0xFF332A3B) else Color(0xFFEADBEE)),
                                    RoundedCornerShape(16.dp)
                                )
                                .clickable { onDateTabSelected(index) }
                                .padding(vertical = 6.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center
                            ) {
                                if (dayOfWeek.isNotBlank()) {
                                    Text(
                                        text = dayOfWeek,
                                        fontSize = 9.5.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isSelected) Color(0xFFE8D4F0) else (if (isDark) Color(0xFFB5ACB9) else Color(0xFF8E8394)),
                                        letterSpacing = 0.5.sp
                                    )
                                    Spacer(modifier = Modifier.height(2.dp))
                                }
                                Text(
                                    text = dayNum,
                                    fontSize = 17.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isSelected) Color.White else (if (isDark) Color(0xFFEDE7EF) else Color(0xFF3E2D44))
                                )
                                Spacer(modifier = Modifier.height(1.dp))
                                Text(
                                    text = monthName,
                                    fontSize = 10.5.sp,
                                    fontWeight = FontWeight.Medium,
                                    color = if (isSelected) Color(0xFFF1E7F5) else (if (isDark) Color(0xFFB5ACB9) else Color(0xFF8E8394))
                                )
                            }
                        }
                    }
                }

                // Inline loading bar when switching dates
                if (uiState.isLoading && data != null) {
                    Spacer(modifier = Modifier.height(8.dp))
                    LinearProgressIndicator(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(3.dp)
                            .clip(RoundedCornerShape(2.dp)),
                        color = MomoraPurplePrimary,
                        trackColor = Color(0xFFF4ECF8)
                    )
                }

                // Rescheduling indicator
                if (uiState.isRescheduling) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(Color(0xFFEDE4F0))
                            .padding(8.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(16.dp),
                                strokeWidth = 2.dp,
                                color = MomoraPurplePrimary
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                text = "Rescheduling appointment...",
                                fontSize = 12.5.sp,
                                fontWeight = FontWeight.Medium,
                                color = MomoraPurpleDark
                            )
                        }
                    }
                }

                // Inline error banner if reload or reschedule failed
                if (uiState.errorMessage != null && data != null) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(Color(0xFFFDF2F2))
                            .border(1.dp, Color(0xFFF2DEDE), RoundedCornerShape(10.dp))
                            .padding(horizontal = 12.dp, vertical = 8.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = formatErrorMessage(uiState.errorMessage ?: "An error occurred"),
                                fontSize = 12.sp,
                                color = Color(0xFFA94442),
                                modifier = Modifier.weight(1f)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "Retry",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = MomoraPurplePrimary,
                                modifier = Modifier.clickable { onRetryClick() }
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Selected Date Header Row
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = (data?.dateText?.takeIf { it.isNotBlank() } ?: "Monday, 23 Nov 2026").sanitizeDoctorText(),
                        fontSize = 15.5.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isDark) Color(0xFFEDE7EF) else Color(0xFF3E2D44)
                    )

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .shadow(elevation = 1.dp, shape = RoundedCornerShape(10.dp))
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (isDark) Color(0xFF1F1A24) else Color.White)
                            .border(1.dp, if (isDark) Color(0xFF332A3B) else Color(0xFFEADBEE), RoundedCornerShape(10.dp))
                            .clickable { onCalendarClick() }
                            .padding(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        CalendarNavIcon(
                            color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76),
                            modifier = Modifier.size(14.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "Calendar",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                val mainAppt = data?.mainAppointment
                val hasAppointments = data != null && data.totalVisitsCount > 0 &&
                        mainAppt != null && mainAppt.patientName != "No appointments" && mainAppt.patientName.isNotBlank()

                if (!hasAppointments) {
                    // EMPTY STATE for chosen date
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .shadow(elevation = 1.dp, shape = RoundedCornerShape(20.dp))
                            .clip(RoundedCornerShape(20.dp))
                            .background(if (isDark) Color(0xFF1F1A24) else Color.White)
                            .border(1.dp, if (isDark) Color(0xFF332A3B) else Color(0xFFEFE8F4), RoundedCornerShape(20.dp))
                            .padding(24.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Box(
                                modifier = Modifier
                                    .size(56.dp)
                                    .clip(CircleShape)
                                    .background(if (isDark) Color(0xFF2E2435) else Color(0xFFF4ECF8)),
                                contentAlignment = Alignment.Center
                            ) {
                                CalendarNavIcon(color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76), modifier = Modifier.size(24.dp))
                            }

                            Spacer(modifier = Modifier.height(12.dp))

                            Text(
                                text = "No appointments scheduled",
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFEDE7EF) else MaterialTheme.colorScheme.onSurface
                            )

                            Spacer(modifier = Modifier.height(4.dp))

                            Text(
                                text = "There are no visits booked for ${(data?.dateText ?: "this date").sanitizeDoctorText()}.",
                                fontSize = 12.5.sp,
                                color = if (isDark) Color(0xFFB5ACB9) else MaterialTheme.colorScheme.onSurfaceVariant,
                                textAlign = TextAlign.Center
                            )

                            Spacer(modifier = Modifier.height(16.dp))

                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(50))
                                    .background(if (isDark) Color(0xFF35263B) else Color(0xFFF1E7F5))
                                    .clickable { onCalendarClick() }
                                    .padding(horizontal = 22.dp, vertical = 9.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = "Pick another date",
                                    fontSize = 12.5.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76)
                                )
                            }
                        }
                    }

                    // Next Upcoming Consultation preview card
                    val nextAppt = data?.nextAppointment
                    if (nextAppt != null && nextAppt.patientName != "No appointments" && nextAppt.patientName.isNotBlank()) {
                        Spacer(modifier = Modifier.height(14.dp))

                        val cleanSubtitle = nextAppt.patientSubtitle
                            .replace("Patient Patient", "Patient")
                            .replace("Patient P-", "P-")
                            .trim()

                        val resolvedNextPatientId: String = if (nextAppt.patientName.contains("Maya", ignoreCase = true) || cleanSubtitle.contains("13042")) {
                            "5"
                        } else if (cleanSubtitle.contains("10006") || nextAppt.patientName.contains("Sarah", ignoreCase = true)) {
                            "6"
                        } else if (cleanSubtitle.contains("10007")) {
                            "7"
                        } else if (cleanSubtitle.contains("10008") || nextAppt.patientName.contains("Priya", ignoreCase = true)) {
                            "8"
                        } else if (cleanSubtitle.contains("10009")) {
                            "9"
                        } else if (cleanSubtitle.contains("10010")) {
                            "10"
                        } else if (cleanSubtitle.contains("10012") || nextAppt.patientName.contains("Tabassum", ignoreCase = true)) {
                            "12"
                        } else {
                            val matchedId = data?.appointments?.find { it.patientName.equals(nextAppt.patientName, ignoreCase = true) || it.id == nextAppt.id }?.patientId?.toString()
                            matchedId ?: run {
                                val match = "P-100(\\d+)".toRegex().find(cleanSubtitle)
                                match?.groupValues?.get(1)?.toIntOrNull()?.toString()
                            } ?: "5"
                        }

                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .shadow(elevation = 2.dp, shape = RoundedCornerShape(18.dp))
                                .clip(RoundedCornerShape(18.dp))
                                .background(if (isDark) Color(0xFF1F1A24) else Color.White)
                                .border(1.dp, if (isDark) Color(0xFF332A3B) else Color(0xFFEADBEE), RoundedCornerShape(18.dp))
                                .clickable {
                                    SelectedPatientHolder.selectedPatientId = resolvedNextPatientId
                                    SelectedPatientHolder.selectedPatientName = nextAppt.patientName
                                    onPatientClick(resolvedNextPatientId, nextAppt.patientName)
                                }
                                .padding(16.dp)
                        ) {
                            Column {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .weight(1f, fill = false)
                                            .clip(RoundedCornerShape(8.dp))
                                            .background(if (isDark) Color(0xFF2E2435) else Color(0xFFF1E7F5))
                                            .padding(horizontal = 10.dp, vertical = 4.dp)
                                    ) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(5.dp)
                                        ) {
                                            ClockIcon(color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76), modifier = Modifier.size(11.dp))
                                            Text(
                                                text = "Next Consultation",
                                                fontSize = 11.sp,
                                                fontWeight = FontWeight.Bold,
                                                color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76),
                                                maxLines = 1
                                            )
                                        }
                                    }

                                    if (nextAppt.timeRange.isNotBlank()) {
                                        Box(
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(8.dp))
                                                .background(if (isDark) Color(0xFF1D3328) else Color(0xFFE2F4EB))
                                                .padding(horizontal = 8.dp, vertical = 4.dp)
                                        ) {
                                            Text(
                                                text = nextAppt.timeRange.formatDoctorTime().replace(" ", ""),
                                                fontSize = 11.sp,
                                                fontWeight = FontWeight.Bold,
                                                color = if (isDark) Color(0xFF88D4A8) else Color(0xFF3D7B59),
                                                maxLines = 1,
                                                softWrap = false
                                            )
                                        }
                                    }
                                }

                                Spacer(modifier = Modifier.height(12.dp))

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        modifier = Modifier.weight(1f),
                                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .size(42.dp)
                                                .clip(CircleShape)
                                                .background(if (isDark) Color(0xFF3B1E28) else Color(0xFFFAF0F3))
                                                .border(1.dp, if (isDark) Color(0xFF552838) else Color(0xFFF5D8E4), CircleShape),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            UserNavIcon(color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76), modifier = Modifier.size(19.dp))
                                        }

                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = nextAppt.patientName.sanitizeDoctorText(),
                                                fontSize = 15.sp,
                                                fontWeight = FontWeight.Bold,
                                                color = if (isDark) Color(0xFFEDE7EF) else MaterialTheme.colorScheme.onSurface
                                            )
                                            Spacer(modifier = Modifier.height(3.dp))
                                            Text(
                                                text = cleanSubtitle.sanitizeDoctorText(),
                                                fontSize = 11.5.sp,
                                                color = if (isDark) Color(0xFFB5ACB9) else MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }
                                    }

                                    Box(
                                        modifier = Modifier
                                            .size(32.dp)
                                            .clip(CircleShape)
                                            .background(if (isDark) Color(0xFF28212F) else Color(0xFFF7F2FA))
                                            .clickable {
                                                SelectedPatientHolder.selectedPatientId = resolvedNextPatientId
                                                SelectedPatientHolder.selectedPatientName = nextAppt.patientName
                                                onPatientClick(resolvedNextPatientId, nextAppt.patientName)
                                            },
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = "›",
                                            fontSize = 18.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76)
                                        )
                                    }
                                }
                            }
                        }
                    }
                } else {
                    // MAIN APPOINTMENT CARD
                    val mainPatient = data?.appointments?.find { it.id == mainAppt?.id }
                        ?: data?.appointments?.firstOrNull()
                    val mainPatientName = mainAppt?.patientName?.takeIf { it.isNotBlank() && it != "No appointments" }
                        ?: mainPatient?.patientName
                        ?: SelectedPatientHolder.selectedPatientName
                        ?: "Patient"
                    val mainPatientId = if (mainPatientName.contains("Maya", ignoreCase = true) || mainAppt?.patientSubtitle?.contains("13042") == true) {
                        "5"
                    } else if (mainPatientName.contains("Sarah", ignoreCase = true)) {
                        "6"
                    } else if (mainPatientName.contains("Priya", ignoreCase = true)) {
                        "8"
                    } else if (mainPatientName.contains("Tabassum", ignoreCase = true)) {
                        "12"
                    } else {
                        mainPatient?.patientId?.toString()
                            ?: SelectedPatientHolder.selectedPatientId
                            ?: "5"
                    }

                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(18.dp))
                            .background(if (isDark) Color(0xFF261F2C) else Color(0xFFF4ECF8))
                            .border(1.dp, if (isDark) Color(0xFF45364E) else Color.Transparent, RoundedCornerShape(18.dp))
                            .clickable {
                                SelectedPatientHolder.selectedPatientId = mainPatientId
                                SelectedPatientHolder.selectedPatientName = mainPatientName
                                onPatientClick(mainPatientId, mainPatientName)
                            }
                            .padding(14.dp)
                    ) {
                        Column {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = (mainAppt?.timeRange ?: "10:30–11:00").formatDoctorTime(),
                                    fontSize = 18.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                                )

                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(50))
                                        .background(if (isDark) Color(0xFF1D3328) else MomoraMintBadgeBg)
                                        .padding(horizontal = 12.dp, vertical = 4.dp)
                                ) {
                                    Text(
                                        text = mainAppt?.statusText ?: "Confirmed",
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isDark) Color(0xFF88D4A8) else MomoraMintBadgeText
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.height(10.dp))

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
                                            .size(36.dp)
                                            .clip(CircleShape)
                                            .background(if (isDark) Color(0xFF35263B) else Color(0xFFEDE4F0)),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        UserNavIcon(color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary, modifier = Modifier.size(16.dp))
                                    }

                                    Spacer(modifier = Modifier.width(12.dp))

                                    Column {
                                        Text(
                                            text = mainPatientName.sanitizeDoctorText(),
                                            fontSize = 14.5.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                                        )
                                        Spacer(modifier = Modifier.height(2.dp))
                                        Text(
                                            text = (mainAppt?.patientSubtitle?.takeIf { it.isNotBlank() }
                                                ?: "Routine consultation").sanitizeDoctorText(),
                                            fontSize = 11.5.sp,
                                            color = if (isDark) Color(0xFFB5ACB9) else MomoraBodyMuted
                                        )
                                    }
                                }

                                Text(
                                    text = "›",
                                    fontSize = 20.sp,
                                    fontWeight = FontWeight.Medium,
                                    color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF8C7F92)
                                )
                            }

                            Spacer(modifier = Modifier.height(10.dp))

                            Text(
                                text = (mainAppt?.notesText?.takeIf { it.isNotBlank() }
                                    ?: "Routine antenatal check · In person").sanitizeDoctorText(),
                                fontSize = 11.5.sp,
                                lineHeight = 15.sp,
                                color = if (isDark) Color(0xFFCAC4D0) else Color(0xFF4A3F50)
                            )

                            Spacer(modifier = Modifier.height(12.dp))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(40.dp)
                                        .clip(RoundedCornerShape(50))
                                        .background(if (isDark) Color(0xFF1F1A24) else Color.White)
                                        .border(1.dp, if (isDark) Color(0xFF332A3B) else Color(0xFFEFE8F4), RoundedCornerShape(50))
                                        .clickable { onRescheduleClick() },
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = "Reschedule",
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                                    )
                                }

                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(40.dp)
                                        .clip(RoundedCornerShape(50))
                                        .background(if (isDark) Color(0xFF9370A3) else MomoraPurplePrimary)
                                        .clickable {
                                            SelectedPatientHolder.selectedPatientId = mainPatientId
                                            SelectedPatientHolder.selectedPatientName = mainPatientName
                                            onPatientClick(mainPatientId, mainPatientName)
                                        },
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = "View record",
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = Color.White
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.height(8.dp))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                if ((mainAppt?.statusText ?: "").equals("Scheduled", ignoreCase = true)) {
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(36.dp)
                                            .clip(RoundedCornerShape(50))
                                            .background(if (isDark) Color(0xFF1D3328) else MomoraMintBadgeBg)
                                            .clickable { onConfirmAppointmentClick() },
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = "Confirm",
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (isDark) Color(0xFF88D4A8) else MomoraMintBadgeText
                                        )
                                    }
                                }

                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(36.dp)
                                        .clip(RoundedCornerShape(50))
                                        .background(if (isDark) Color(0xFF3A1D22) else Color(0xFFFDECEA))
                                        .border(
                                            1.dp,
                                            if (isDark) Color(0xFF5D2D35) else Color(0xFFF5C6CB),
                                            RoundedCornerShape(50)
                                        )
                                        .clickable { onCancelAppointmentClick() },
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = "Cancel appointment",
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isDark) Color(0xFFFFB4AB) else Color(0xFFB71C1C)
                                    )
                                }
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(14.dp))

                    // Other Compact Appointments List
                    if (!data?.otherAppointments.isNullOrEmpty()) {
                        Column(
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            data?.otherAppointments?.forEach { item ->
                                val patientItem = data.appointments.find { it.id == item.id }
                                val pId = patientItem?.patientId?.toString()
                                    ?: item.patientId?.toString()
                                    ?: "5"
                                DoctorCompactAppointmentCard(
                                    item = item,
                                    onClick = {
                                        SelectedPatientHolder.selectedPatientId = pId
                                        SelectedPatientHolder.selectedPatientName = item.patientName
                                        onPatientClick(pId, item.patientName)
                                    }
                                )
                            }
                        }
                        Spacer(modifier = Modifier.height(14.dp))
                    }
                }

                // Visits Summary Section (3 Stats Cards: Visits, Completed, Upcoming)
                val totalVisits = data?.totalVisitsCount ?: 0
                val completedVisits = data?.completedVisitsCount ?: 0
                val upcomingVisits = data?.upcomingVisitsCount ?: 0

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    // 1. Total Visits
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .shadow(elevation = 1.dp, shape = RoundedCornerShape(16.dp))
                            .clip(RoundedCornerShape(16.dp))
                            .background(if (isDark) Color(0xFF261F2C) else Color(0xFFF4ECF8))
                            .border(1.dp, if (isDark) Color(0xFF45364E) else Color(0xFFEADBEE), RoundedCornerShape(16.dp))
                            .padding(horizontal = 10.dp, vertical = 12.dp)
                    ) {
                        Column {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "VISITS",
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    letterSpacing = 0.5.sp,
                                    color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76)
                                )
                                Box(
                                    modifier = Modifier
                                        .size(22.dp)
                                        .clip(CircleShape)
                                        .background(if (isDark) Color(0xFF35263B) else Color.White),
                                    contentAlignment = Alignment.Center
                                ) {
                                    CalendarNavIcon(color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76), modifier = Modifier.size(11.dp))
                                }
                            }
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = "$totalVisits",
                                fontSize = 20.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFEDE7EF) else Color(0xFF3E2D44)
                            )
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(
                                text = if (totalVisits == 1) "1 booked" else "$totalVisits booked",
                                fontSize = 10.5.sp,
                                color = if (isDark) Color(0xFFB5ACB9) else Color(0xFF7A6882)
                            )
                        }
                    }

                    // 2. Completed Visits
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .shadow(elevation = 1.dp, shape = RoundedCornerShape(16.dp))
                            .clip(RoundedCornerShape(16.dp))
                            .background(if (isDark) Color(0xFF1D3328) else Color(0xFFEBF7F0))
                            .border(1.dp, if (isDark) Color(0xFF2C4D3D) else Color(0xFFC7EBD7), RoundedCornerShape(16.dp))
                            .padding(horizontal = 10.dp, vertical = 12.dp)
                    ) {
                        Column {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "DONE",
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    letterSpacing = 0.5.sp,
                                    color = if (isDark) Color(0xFF88D4A8) else Color(0xFF26593D)
                                )
                                Box(
                                    modifier = Modifier
                                        .size(22.dp)
                                        .clip(CircleShape)
                                        .background(if (isDark) Color(0xFF264032) else Color.White),
                                    contentAlignment = Alignment.Center
                                ) {
                                    CheckmarkIcon(color = if (isDark) Color(0xFF88D4A8) else Color(0xFF26593D), modifier = Modifier.size(11.dp))
                                }
                            }
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = "$completedVisits",
                                fontSize = 20.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFEDE7EF) else Color(0xFF1E4630)
                            )
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(
                                text = if (completedVisits == 1) "1 finished" else "$completedVisits finished",
                                fontSize = 10.5.sp,
                                color = if (isDark) Color(0xFF88D4A8) else Color(0xFF4B8062)
                            )
                        }
                    }

                    // 3. Upcoming Visits
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .shadow(elevation = 1.dp, shape = RoundedCornerShape(16.dp))
                            .clip(RoundedCornerShape(16.dp))
                            .background(if (isDark) Color(0xFF3B1E28) else Color(0xFFFAF0F3))
                            .border(1.dp, if (isDark) Color(0xFF552838) else Color(0xFFF5D8E4), RoundedCornerShape(16.dp))
                            .padding(horizontal = 10.dp, vertical = 12.dp)
                    ) {
                        Column {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "UPCOMING",
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    letterSpacing = 0.5.sp,
                                    color = if (isDark) Color(0xFFFFB2CB) else Color(0xFF8A3358)
                                )
                                Box(
                                    modifier = Modifier
                                        .size(22.dp)
                                        .clip(CircleShape)
                                        .background(if (isDark) Color(0xFF4D2232) else Color.White),
                                    contentAlignment = Alignment.Center
                                ) {
                                    ClockIcon(color = if (isDark) Color(0xFFFFB2CB) else Color(0xFF8A3358), modifier = Modifier.size(11.dp))
                                }
                            }
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = "$upcomingVisits",
                                fontSize = 20.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFEDE7EF) else Color(0xFF5A1E37)
                            )
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(
                                text = if (upcomingVisits == 1) "1 pending" else "$upcomingVisits pending",
                                fontSize = 10.5.sp,
                                color = if (isDark) Color(0xFFFFB2CB) else Color(0xFF944B68)
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Manage clinic availability Button
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .shadow(elevation = 1.dp, shape = RoundedCornerShape(50))
                        .clip(RoundedCornerShape(50))
                        .background(if (isDark) Color(0xFF1F1A24) else Color.White)
                        .border(1.dp, if (isDark) Color(0xFF332A3B) else Color(0xFFEADBEE), RoundedCornerShape(50))
                        .clickable { onManageAvailabilityClick() },
                    contentAlignment = Alignment.Center
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        CalendarNavIcon(color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76), modifier = Modifier.size(16.dp))
                        Text(
                            text = "Manage clinic availability",
                            fontSize = 13.5.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (isDark) Color(0xFFD4B3DC) else Color(0xFF6E4F76)
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(16.dp))
        }

        // 3. Doctor Bottom Navigation Bar
        DoctorBottomNavBar(
            selectedIndex = selectedNavIndex,
            onTabSelected = onNavTabSelected
        )
    }
}

@Composable
private fun DoctorCompactAppointmentCard(
    item: DoctorCompactAppointment,
    onClick: () -> Unit = {}
) {
    val isDark = ThemeManager.isDarkTheme()
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(if (isDark) Color(0xFF1F1A24) else Color.White)
            .border(1.dp, if (isDark) Color(0xFF332A3B) else Color(0xFFEFE8F4), RoundedCornerShape(16.dp))
            .clickable { onClick() }
            .padding(12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
            ) {
                val iconBg = if (isDark) {
                    if (item.isVideo) Color(0xFF35263B) else Color(0xFF1D3328)
                } else {
                    if (item.isVideo) Color(0xFFEDE4F0) else MomoraMintBadgeBg
                }
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .clip(CircleShape)
                        .background(iconBg),
                    contentAlignment = Alignment.Center
                ) {
                    if (item.isVideo) {
                        VideoIcon(color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary, modifier = Modifier.size(16.dp))
                    } else {
                        ClinicIcon(color = if (isDark) Color(0xFF88D4A8) else MomoraMintBadgeText, modifier = Modifier.size(16.dp))
                    }
                }

                Spacer(modifier = Modifier.width(12.dp))

                Column {
                    Text(
                        text = "${item.patientName.sanitizeDoctorText()} · ${item.timeText.formatDoctorTime()}",
                        fontSize = 13.5.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = item.visitTypeAndMode.sanitizeDoctorText(),
                        fontSize = 11.5.sp,
                        color = if (isDark) Color(0xFFB5ACB9) else MomoraBodyMuted
                    )
                }
            }

            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(
                        if (isDark) {
                            if (item.isVideo) Color(0xFF35263B) else Color(0xFF1D3328)
                        } else {
                            if (item.isVideo) Color(0xFFF4ECF8) else MomoraMintBadgeBg
                        }
                    )
                    .padding(horizontal = 12.dp, vertical = 4.dp)
            ) {
                Text(
                    text = item.statusText,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) {
                        if (item.isVideo) Color(0xFFD4B3DC) else Color(0xFF88D4A8)
                    } else {
                        if (item.isVideo) MomoraPurplePrimary else MomoraMintBadgeText
                    }
                )
            }
        }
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
private fun ClinicIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 1.8.dp.toPx()

        drawRect(color = color, style = Stroke(width = strokeWidth))
        drawLine(color = color, start = Offset(w * 0.50f, h * 0.30f), end = Offset(w * 0.50f, h * 0.70f), strokeWidth = strokeWidth)
        drawLine(color = color, start = Offset(w * 0.30f, h * 0.50f), end = Offset(w * 0.70f, h * 0.50f), strokeWidth = strokeWidth)
    }
}

@Composable
private fun VideoIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 1.8.dp.toPx()

        drawRect(
            color = color,
            topLeft = Offset(w * 0.15f, h * 0.28f),
            size = Size(w * 0.50f, h * 0.44f),
            style = Stroke(width = strokeWidth)
        )

        val trianglePath = Path().apply {
            moveTo(w * 0.65f, h * 0.40f)
            lineTo(w * 0.85f, h * 0.28f)
            lineTo(w * 0.85f, h * 0.72f)
            lineTo(w * 0.65f, h * 0.60f)
            close()
        }
        drawPath(trianglePath, color = color, style = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round))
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

@Composable
private fun UserNavIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 1.8.dp.toPx()

        drawCircle(color = color, radius = w * 0.20f, center = Offset(w * 0.50f, h * 0.35f), style = Stroke(width = strokeWidth))

        val bodyArc = Path().apply {
            moveTo(w * 0.20f, h * 0.80f)
            cubicTo(w * 0.30f, h * 0.60f, w * 0.70f, h * 0.60f, w * 0.80f, h * 0.80f)
        }
        drawPath(bodyArc, color = color, style = Stroke(width = strokeWidth, cap = StrokeCap.Round))
    }
}

@Composable
private fun BackArrowIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 2.dp.toPx()

        val arrowPath = Path().apply {
            moveTo(w * 0.65f, h * 0.20f)
            lineTo(w * 0.35f, h * 0.50f)
            lineTo(w * 0.65f, h * 0.80f)
        }
        drawPath(path = arrowPath, color = color, style = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

@Composable
private fun ClockIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 1.6.dp.toPx()

        drawCircle(color = color, radius = w * 0.42f, center = Offset(w * 0.5f, h * 0.5f), style = Stroke(width = strokeWidth))
        drawLine(color = color, start = Offset(w * 0.5f, h * 0.5f), end = Offset(w * 0.5f, h * 0.26f), strokeWidth = strokeWidth, cap = StrokeCap.Round)
        drawLine(color = color, start = Offset(w * 0.5f, h * 0.5f), end = Offset(w * 0.72f, h * 0.5f), strokeWidth = strokeWidth, cap = StrokeCap.Round)
    }
}

@Composable
private fun CheckmarkIcon(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokeWidth = 1.8.dp.toPx()

        val checkPath = Path().apply {
            moveTo(w * 0.20f, h * 0.52f)
            lineTo(w * 0.42f, h * 0.74f)
            lineTo(w * 0.82f, h * 0.28f)
        }
        drawPath(path = checkPath, color = color, style = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

private fun formatTabComponents(label: String, selectedDate: String?): Triple<String, String, String> {
    val clean = label.trim()
    val parts = clean.split(" ")
    val dayNum = parts.getOrNull(0) ?: ""
    val monthName = parts.getOrNull(1) ?: ""

    val todayCal = Calendar.getInstance()
    val baseYear = if (!selectedDate.isNullOrBlank() && selectedDate.length >= 4) {
        selectedDate.substring(0, 4).toIntOrNull() ?: todayCal.get(Calendar.YEAR)
    } else {
        todayCal.get(Calendar.YEAR)
    }

    val dayOfWeek = try {
        val sdf = SimpleDateFormat("d MMM yyyy", Locale.ENGLISH)
        val d = sdf.parse("$dayNum $monthName $baseYear")
        if (d != null) {
            val cal = Calendar.getInstance().apply { time = d }
            val todayMonth = todayCal.get(Calendar.MONTH)
            val tabMonth = cal.get(Calendar.MONTH)
            if (todayMonth >= Calendar.NOVEMBER && tabMonth <= Calendar.FEBRUARY) {
                cal.set(Calendar.YEAR, baseYear + 1)
            }
            SimpleDateFormat("EEE", Locale.ENGLISH).format(cal.time).uppercase(Locale.ENGLISH)
        } else ""
    } catch (_: Exception) {
        ""
    }
    return Triple(dayOfWeek, dayNum, monthName)
}

@Preview(showBackground = true, widthDp = 360, heightDp = 760)
@Composable
fun DoctorScheduleScreenPreview() {
    DoctorScheduleScreenContent()
}
