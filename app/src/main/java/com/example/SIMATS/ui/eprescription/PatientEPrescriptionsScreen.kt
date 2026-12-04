package com.example.SIMATS.ui.eprescription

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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.SIMATS.data.model.PatientPrescriptionItem
import com.example.SIMATS.data.model.PrescriptionMedicineItem
import com.example.SIMATS.ui.components.formatErrorMessage
import com.example.SIMATS.ui.theme.InterFontFamily
import com.example.SIMATS.ui.theme.MomoraMintBadgeBg
import com.example.SIMATS.ui.theme.MomoraMintBadgeText
import com.example.SIMATS.ui.theme.MomoraPinkCircleBg
import com.example.SIMATS.ui.theme.MomoraPurpleDark
import com.example.SIMATS.ui.theme.MomoraPurplePrimary
import com.example.SIMATS.ui.theme.MomoraScreenBackground
import com.example.SIMATS.ui.theme.ThemeManager

private data class PrescriptionStatusStyle(
    val badgeBg: Color,
    val badgeText: Color,
    val label: String
)

private fun prescriptionStatusStyle(effectiveStatus: String, isDark: Boolean): PrescriptionStatusStyle {
    return when (effectiveStatus) {
        "issued" -> PrescriptionStatusStyle(
            badgeBg = if (isDark) Color(0xFF1D3328) else MomoraMintBadgeBg,
            badgeText = if (isDark) Color(0xFF88D4A8) else MomoraMintBadgeText,
            label = "Issued"
        )
        "dispensed" -> PrescriptionStatusStyle(
            badgeBg = if (isDark) Color(0xFF281E32) else Color(0xFFEDE4F5),
            badgeText = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary,
            label = "Dispensed"
        )
        "cancelled" -> PrescriptionStatusStyle(
            badgeBg = if (isDark) Color(0xFF3A1D22) else Color(0xFFFDECEA),
            badgeText = if (isDark) Color(0xFFFFB4AB) else Color(0xFFB71C1C),
            label = "Cancelled"
        )
        else -> PrescriptionStatusStyle(
            badgeBg = if (isDark) Color(0xFF382A1D) else Color(0xFFFFF3E0),
            badgeText = if (isDark) Color(0xFFFFCC80) else Color(0xFFE65100),
            label = "Expired"
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PatientEPrescriptionsScreen(
    viewModel: PatientEPrescriptionsViewModel,
    onNavigateBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val uiState by viewModel.uiState.collectAsState()
    val isDark = ThemeManager.isDarkTheme()

    val displayedItems = when (uiState.selectedTab) {
        PatientPrescriptionTab.ACTIVE -> uiState.activePrescriptions
        PatientPrescriptionTab.HISTORY -> uiState.historyPrescriptions
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(if (isDark) Color(0xFF141218) else MomoraScreenBackground)
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        EPrescriptionTopBar(
            title = "My E-Prescriptions",
            subtitle = "Digital prescriptions",
            isDark = isDark,
            onBackClick = onNavigateBack,
            trailingContent = {
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(if (isDark) Color(0xFF281E32) else Color(0xFFF4ECF8))
                        .clickable(enabled = !uiState.isLoading) { viewModel.loadPrescriptions() }
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = if (uiState.isLoading) "Refreshing..." else "Refresh",
                        fontFamily = InterFontFamily,
                        fontSize = 11.5.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                    )
                }
            }
        )

        if (uiState.isLoading && uiState.prescriptions.isNotEmpty()) {
            LinearProgressIndicator(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(2.dp),
                color = MomoraPurplePrimary,
                trackColor = if (isDark) Color(0xFF281E32) else Color(0xFFF4ECF8)
            )
        }

        if (uiState.isLoading && uiState.prescriptions.isEmpty()) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                CircularProgressIndicator(color = MomoraPurplePrimary)
            }
        } else if (uiState.errorMessage != null && uiState.prescriptions.isEmpty()) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(24.dp),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = formatErrorMessage(uiState.errorMessage ?: "Unable to load e-prescriptions"),
                        fontFamily = InterFontFamily,
                        fontSize = 13.5.sp,
                        color = if (isDark) Color(0xFFFFB4AB) else Color(0xFFB71C1C),
                        textAlign = TextAlign.Center
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(50))
                            .background(MomoraPurplePrimary)
                            .clickable { viewModel.loadPrescriptions() }
                            .padding(horizontal = 24.dp, vertical = 10.dp)
                    ) {
                        Text(
                            text = "Retry",
                            fontFamily = InterFontFamily,
                            fontSize = 13.5.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }
            }
        } else if (uiState.prescriptions.isEmpty()) {
            EmptyPrescriptionState(
                title = "No e-prescriptions yet",
                message = "When your doctor issues a digital prescription for you, it will appear here.",
                isDark = isDark,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
            )
        } else {
            if (!uiState.errorMessage.isNullOrBlank()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 4.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (isDark) Color(0xFF3A1D22) else Color(0xFFFDECEA))
                        .padding(horizontal = 12.dp, vertical = 8.dp)
                ) {
                    Text(
                        text = formatErrorMessage(uiState.errorMessage ?: ""),
                        fontFamily = InterFontFamily,
                        fontSize = 12.sp,
                        color = if (isDark) Color(0xFFFFB4AB) else Color(0xFFB71C1C)
                    )
                }
            }

            PrescriptionSegmentedTabs(
                selectedTab = uiState.selectedTab,
                activeCount = uiState.activePrescriptions.size,
                historyCount = uiState.historyPrescriptions.size,
                isDark = isDark,
                onSelectTab = viewModel::selectTab,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 6.dp)
            )

            Spacer(modifier = Modifier.height(6.dp))

            if (displayedItems.isEmpty()) {
                val isActiveTab = uiState.selectedTab == PatientPrescriptionTab.ACTIVE
                EmptyPrescriptionState(
                    title = if (isActiveTab) "No active prescriptions" else "No prescription history",
                    message = if (isActiveTab) {
                        "You currently have no active prescriptions awaiting pharmacy dispensing."
                    } else {
                        "Dispensed, expired, and cancelled prescriptions will appear here."
                    },
                    isDark = isDark,
                    actionLabel = if (isActiveTab && uiState.historyPrescriptions.isNotEmpty()) {
                        "View History (${uiState.historyPrescriptions.size})"
                    } else if (!isActiveTab && uiState.activePrescriptions.isNotEmpty()) {
                        "View Active (${uiState.activePrescriptions.size})"
                    } else {
                        null
                    },
                    onActionClick = {
                        viewModel.selectTab(
                            if (isActiveTab) PatientPrescriptionTab.HISTORY else PatientPrescriptionTab.ACTIVE
                        )
                    },
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                )
            } else {
                LazyColumn(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    items(
                        items = displayedItems,
                        key = { it.prescription_id }
                    ) { rx ->
                        CompactPrescriptionCard(
                            item = rx,
                            isDark = isDark,
                            onViewDetails = { viewModel.openDetails(rx) }
                        )
                    }
                    item {
                        Spacer(modifier = Modifier.height(16.dp))
                    }
                }
            }
        }
    }

    val selectedItem = uiState.selectedPrescription
    if (selectedItem != null) {
        ModalBottomSheet(
            onDismissRequest = viewModel::closeDetails,
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
            containerColor = if (isDark) Color(0xFF1A1620) else Color.White,
            shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp)
        ) {
            PrescriptionDetailsSheetContent(
                item = selectedItem,
                isDark = isDark,
                onClose = viewModel::closeDetails
            )
        }
    }
}

@Composable
private fun PrescriptionSegmentedTabs(
    selectedTab: PatientPrescriptionTab,
    activeCount: Int,
    historyCount: Int,
    isDark: Boolean,
    onSelectTab: (PatientPrescriptionTab) -> Unit,
    modifier: Modifier = Modifier
) {
    val containerBg = if (isDark) Color(0xFF1E1A24) else Color(0xFFF6EFF9)
    val containerBorder = if (isDark) Color(0xFF33293D) else Color(0xFFEADBEE)

    Row(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(containerBg)
            .border(1.dp, containerBorder, RoundedCornerShape(16.dp))
            .padding(4.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        TabPillButton(
            label = "Active",
            count = activeCount,
            selected = selectedTab == PatientPrescriptionTab.ACTIVE,
            isDark = isDark,
            onClick = { onSelectTab(PatientPrescriptionTab.ACTIVE) },
            modifier = Modifier.weight(1f)
        )
        TabPillButton(
            label = "History",
            count = historyCount,
            selected = selectedTab == PatientPrescriptionTab.HISTORY,
            isDark = isDark,
            onClick = { onSelectTab(PatientPrescriptionTab.HISTORY) },
            modifier = Modifier.weight(1f)
        )
    }
}

@Composable
private fun TabPillButton(
    label: String,
    count: Int,
    selected: Boolean,
    isDark: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val selectedBg = if (isDark) Color(0xFF32253E) else Color.White
    val countBg = when {
        selected && isDark -> Color(0xFF4B375D)
        selected -> MomoraPinkCircleBg
        isDark -> Color(0xFF28212F)
        else -> Color(0xFFEDE4F5)
    }
    val textColor = when {
        selected && isDark -> Color(0xFFF1E7F5)
        selected -> MomoraPurpleDark
        isDark -> Color(0xFFA69CAD)
        else -> Color(0xFF6B5D73)
    }

    Row(
        modifier = modifier
            .then(
                if (selected) {
                    Modifier.shadow(elevation = 1.dp, shape = RoundedCornerShape(12.dp))
                } else {
                    Modifier
                }
            )
            .clip(RoundedCornerShape(12.dp))
            .background(if (selected) selectedBg else Color.Transparent)
            .clickable(onClick = onClick)
            .padding(vertical = 9.dp, horizontal = 10.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            fontFamily = InterFontFamily,
            fontSize = 13.sp,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
            color = textColor
        )
        Spacer(modifier = Modifier.width(6.dp))
        Box(
            modifier = Modifier
                .clip(RoundedCornerShape(50))
                .background(countBg)
                .padding(horizontal = 7.dp, vertical = 2.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = count.toString(),
                fontFamily = InterFontFamily,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                color = if (selected) {
                    if (isDark) Color(0xFFE8D5F0) else MomoraPurplePrimary
                } else {
                    textColor
                }
            )
        }
    }
}

@Composable
private fun CompactPrescriptionCard(
    item: PatientPrescriptionItem,
    isDark: Boolean,
    onViewDetails: () -> Unit
) {
    val cardBg = if (isDark) Color(0xFF1E1A24) else Color.White
    val cardBorder = if (isDark) Color(0xFF382E40) else Color(0xFFEADBEE)
    val effectiveStatus = resolveEffectivePrescriptionStatus(item)
    val statusStyle = prescriptionStatusStyle(effectiveStatus, isDark)
    val diagnosisText = item.diagnosis_note?.trim().takeIf { !it.isNullOrEmpty() } ?: "General consultation"

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .shadow(elevation = 1.5.dp, shape = RoundedCornerShape(18.dp))
            .clip(RoundedCornerShape(18.dp))
            .background(cardBg)
            .border(1.dp, cardBorder, RoundedCornerShape(18.dp))
            .clickable(onClick = onViewDetails)
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = item.doctor_name.ifBlank { "Attending Doctor" },
                    fontFamily = InterFontFamily,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = item.hospital_name.ifBlank { "Clinic" },
                    fontFamily = InterFontFamily,
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Spacer(modifier = Modifier.width(8.dp))

            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(statusStyle.badgeBg)
                    .padding(horizontal = 10.dp, vertical = 4.dp)
            ) {
                Text(
                    text = statusStyle.label,
                    fontFamily = InterFontFamily,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = statusStyle.badgeText
                )
            }
        }

        Text(
            text = diagnosisText,
            fontFamily = InterFontFamily,
            fontSize = 13.sp,
            fontWeight = FontWeight.Medium,
            color = MaterialTheme.colorScheme.onSurface,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Issued ${formatUtcTimestamp(item.created_at)}",
                fontFamily = InterFontFamily,
                fontSize = 11.5.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.weight(1f),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )

            Spacer(modifier = Modifier.width(8.dp))

            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(if (isDark) Color(0xFF281E32) else MomoraPinkCircleBg)
                    .clickable(onClick = onViewDetails)
                    .padding(horizontal = 12.dp, vertical = 6.dp)
            ) {
                Text(
                    text = "View Details",
                    fontFamily = InterFontFamily,
                    fontSize = 11.5.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                )
            }
        }
    }
}

@Composable
private fun PrescriptionDetailsSheetContent(
    item: PatientPrescriptionItem,
    isDark: Boolean,
    onClose: () -> Unit
) {
    val effectiveStatus = resolveEffectivePrescriptionStatus(item)
    val statusStyle = prescriptionStatusStyle(effectiveStatus, isDark)
    val sectionBg = if (isDark) Color(0xFF231D2B) else Color(0xFFFAF7FC)
    val sectionBorder = if (isDark) Color(0xFF352C40) else Color(0xFFEADBEE)
    val accentBg = if (isDark) Color(0xFF281E32) else Color(0xFFF4ECF8)

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp)
            .padding(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Sheet Header: Doctor, Clinic, Status
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = item.doctor_name.ifBlank { "Attending Doctor" },
                    fontFamily = InterFontFamily,
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = item.hospital_name.ifBlank { "Clinic" },
                    fontFamily = InterFontFamily,
                    fontSize = 12.5.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                if (item.prescription_id > 0) {
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = "Prescription #${item.prescription_id}",
                        fontFamily = InterFontFamily,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Medium,
                        color = if (isDark) Color(0xFFB4A7BE) else MomoraPurplePrimary
                    )
                }
            }

            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(statusStyle.badgeBg)
                    .padding(horizontal = 12.dp, vertical = 5.dp)
            ) {
                Text(
                    text = statusStyle.label,
                    fontFamily = InterFontFamily,
                    fontSize = 11.5.sp,
                    fontWeight = FontWeight.Bold,
                    color = statusStyle.badgeText
                )
            }
        }

        // Clinical Guidance: Diagnosis & Doctor Instructions
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(sectionBg)
                .border(1.dp, sectionBorder, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            DetailLabelValue(
                label = "DIAGNOSIS",
                value = item.diagnosis_note?.trim().takeIf { !it.isNullOrEmpty() } ?: "Not specified",
                isDark = isDark
            )
            HorizontalDivider(color = sectionBorder)
            DetailLabelValue(
                label = "INSTRUCTIONS",
                value = item.doctor_instructions?.trim().takeIf { !it.isNullOrEmpty() }
                    ?: "No additional doctor instructions provided",
                isDark = isDark
            )
        }

        // Medicines Section
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                text = "Medicines (${item.medicines.size})",
                fontFamily = InterFontFamily,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
                color = if (isDark) Color(0xFFD4B3DC) else MomoraPurpleDark
            )

            if (item.medicines.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(sectionBg)
                        .border(1.dp, sectionBorder, RoundedCornerShape(14.dp))
                        .padding(14.dp)
                ) {
                    Text(
                        text = "No medicines recorded on this prescription.",
                        fontFamily = InterFontFamily,
                        fontSize = 12.5.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            } else {
                item.medicines.forEach { med ->
                    MedicineDetailCard(
                        med = med,
                        isDark = isDark,
                        sectionBg = sectionBg,
                        sectionBorder = sectionBorder
                    )
                }
            }
        }

        // Dates & Dispensing Information
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(sectionBg)
                .border(1.dp, sectionBorder, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                DetailLabelValue(
                    label = "ISSUED DATE",
                    value = formatUtcTimestamp(item.created_at),
                    isDark = isDark,
                    modifier = Modifier.weight(1f)
                )
                DetailLabelValue(
                    label = "EXPIRY DATE",
                    value = formatUtcTimestamp(item.expires_at),
                    isDark = isDark,
                    modifier = Modifier.weight(1f)
                )
            }

            val hasDispensingData = effectiveStatus == "dispensed" ||
                !item.pharmacy_name.isNullOrBlank() ||
                !item.pharmacist_name.isNullOrBlank() ||
                !item.dispensed_at.isNullOrBlank()

            HorizontalDivider(color = sectionBorder)

            if (hasDispensingData) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    DetailLabelValue(
                        label = "PHARMACY",
                        value = item.pharmacy_name?.trim().takeIf { !it.isNullOrEmpty() } ?: "Not specified",
                        isDark = isDark,
                        modifier = Modifier.weight(1f)
                    )
                    DetailLabelValue(
                        label = "PHARMACIST",
                        value = item.pharmacist_name?.trim().takeIf { !it.isNullOrEmpty() } ?: "Not specified",
                        isDark = isDark,
                        modifier = Modifier.weight(1f)
                    )
                }
                DetailLabelValue(
                    label = "DISPENSED DATE & TIME",
                    value = formatUtcTimestamp(item.dispensed_at),
                    isDark = isDark
                )
            } else {
                DetailLabelValue(
                    label = "DISPENSING STATUS",
                    value = if (effectiveStatus == "issued") {
                        "Not yet dispensed"
                    } else {
                        "Not dispensed"
                    },
                    isDark = isDark
                )
            }
        }

        // Verification Code / Explanation moved cleanly inside the details view
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(14.dp))
                .background(accentBg)
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Text(
                text = "PHARMACY VERIFICATION",
                fontFamily = InterFontFamily,
                fontSize = 10.5.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = 0.6.sp,
                color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
            )
            if (!item.verification_code.isNullOrBlank()) {
                Text(
                    text = "Verification Code: ${item.verification_code}",
                    fontFamily = InterFontFamily,
                    fontSize = 13.5.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                )
            } else {
                Text(
                    text = "Verification code is provided once at issuance by your doctor (not stored in plain text).",
                    fontFamily = InterFontFamily,
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(50))
                .background(MomoraPurplePrimary)
                .clickable(onClick = onClose)
                .padding(vertical = 13.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = "Close",
                fontFamily = InterFontFamily,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
                color = Color.White
            )
        }
    }
}

@Composable
private fun MedicineDetailCard(
    med: PrescriptionMedicineItem,
    isDark: Boolean,
    sectionBg: Color,
    sectionBorder: Color
) {
    val strengthPart = if (!med.strength.isNullOrBlank()) " (${med.strength.trim()})" else ""

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(sectionBg)
            .border(1.dp, sectionBorder, RoundedCornerShape(14.dp))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Text(
            text = "${med.medicine_name.ifBlank { "Medicine" }}$strengthPart",
            fontFamily = InterFontFamily,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
            color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            DetailLabelValue(
                label = "DOSAGE",
                value = med.dosage.trim().ifEmpty { "Not specified" },
                isDark = isDark,
                modifier = Modifier.weight(1f)
            )
            DetailLabelValue(
                label = "FREQUENCY",
                value = med.frequency.trim().ifEmpty { "Not specified" },
                isDark = isDark,
                modifier = Modifier.weight(1f)
            )
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            DetailLabelValue(
                label = "DURATION",
                value = med.duration.trim().ifEmpty { "Not specified" },
                isDark = isDark,
                modifier = Modifier.weight(1f)
            )
            DetailLabelValue(
                label = "QUANTITY",
                value = med.quantity?.trim().takeIf { !it.isNullOrEmpty() } ?: "Not specified",
                isDark = isDark,
                modifier = Modifier.weight(1f)
            )
        }

        DetailLabelValue(
            label = "MEDICINE INSTRUCTIONS",
            value = med.instructions?.trim().takeIf { !it.isNullOrEmpty() } ?: "No specific instructions",
            isDark = isDark
        )
    }
}

@Composable
private fun DetailLabelValue(
    label: String,
    value: String,
    isDark: Boolean,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
            text = label,
            fontFamily = InterFontFamily,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            letterSpacing = 0.5.sp,
            color = if (isDark) Color(0xFFB4A7BE) else Color(0xFF7D7584)
        )
        Text(
            text = value,
            fontFamily = InterFontFamily,
            fontSize = 12.5.sp,
            fontWeight = FontWeight.Medium,
            color = if (isDark) Color(0xFFEDE7EF) else MaterialTheme.colorScheme.onSurface
        )
    }
}

@Composable
private fun EmptyPrescriptionState(
    title: String,
    message: String,
    isDark: Boolean,
    modifier: Modifier = Modifier,
    actionLabel: String? = null,
    onActionClick: (() -> Unit)? = null
) {
    Box(
        modifier = modifier.padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                modifier = Modifier
                    .size(56.dp)
                    .clip(CircleShape)
                    .background(if (isDark) Color(0xFF281E32) else Color(0xFFF4ECF8)),
                contentAlignment = Alignment.Center
            ) {
                PrescriptionDocIcon(
                    color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary,
                    modifier = Modifier.size(24.dp)
                )
            }
            Spacer(modifier = Modifier.height(12.dp))
            Text(
                text = title,
                fontFamily = InterFontFamily,
                fontSize = 16.sp,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = message,
                fontFamily = InterFontFamily,
                fontSize = 12.5.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center
            )
            if (!actionLabel.isNullOrBlank() && onActionClick != null) {
                Spacer(modifier = Modifier.height(14.dp))
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(if (isDark) Color(0xFF281E32) else MomoraPinkCircleBg)
                        .clickable(onClick = onActionClick)
                        .padding(horizontal = 16.dp, vertical = 8.dp)
                ) {
                    Text(
                        text = actionLabel,
                        fontFamily = InterFontFamily,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                    )
                }
            }
        }
    }
}
