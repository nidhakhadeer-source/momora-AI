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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.SIMATS.data.model.PatientPrescriptionItem
import com.example.SIMATS.ui.components.formatErrorMessage
import com.example.SIMATS.ui.theme.InterFontFamily
import com.example.SIMATS.ui.theme.MomoraMintBadgeBg
import com.example.SIMATS.ui.theme.MomoraMintBadgeText
import com.example.SIMATS.ui.theme.MomoraPurpleDark
import com.example.SIMATS.ui.theme.MomoraPurplePrimary
import com.example.SIMATS.ui.theme.MomoraScreenBackground
import com.example.SIMATS.ui.theme.ThemeManager

@Composable
fun PatientEPrescriptionsScreen(
    viewModel: PatientEPrescriptionsViewModel,
    onNavigateBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val uiState by viewModel.uiState.collectAsState()
    val isDark = ThemeManager.isDarkTheme()
    val scrollState = rememberScrollState()

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(if (isDark) Color(0xFF141218) else MomoraScreenBackground)
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        EPrescriptionTopBar(
            title = "My E-Prescriptions",
            subtitle = "Digital prescriptions issued by your doctor",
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
                        text = "Refresh",
                        fontFamily = InterFontFamily,
                        fontSize = 11.5.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                    )
                }
            }
        )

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
                        color = Color(0xFFB71C1C),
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
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(24.dp),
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
                        text = "No e-prescriptions yet",
                        fontFamily = InterFontFamily,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "When your doctor issues a digital prescription for you, it will appear here with its status and medicine details.",
                        fontFamily = InterFontFamily,
                        fontSize = 12.5.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center
                    )
                }
            }
        } else {
            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(scrollState)
                    .padding(horizontal = 20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                uiState.prescriptions.forEach { rx ->
                    PatientPrescriptionCard(item = rx, isDark = isDark)
                }
                Spacer(modifier = Modifier.height(16.dp))
            }
        }
    }
}

@Composable
private fun PatientPrescriptionCard(
    item: PatientPrescriptionItem,
    isDark: Boolean
) {
    val cardBg = if (isDark) Color(0xFF1E1A24) else Color.White
    val cardBorder = if (isDark) Color(0xFF382E40) else Color(0xFFEADBEE)
    val accentBg = if (isDark) Color(0xFF281E32) else Color(0xFFF4ECF8)

    val normStatus = item.status.trim().lowercase()
    val (badgeBg, badgeText, statusLabel) = when (normStatus) {
        "issued" -> Triple(
            if (isDark) Color(0xFF1D3328) else MomoraMintBadgeBg,
            if (isDark) Color(0xFF88D4A8) else MomoraMintBadgeText,
            "Issued"
        )
        "dispensed" -> Triple(
            if (isDark) Color(0xFF281E32) else Color(0xFFEDE4F5),
            if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary,
            "Dispensed"
        )
        "cancelled" -> Triple(
            if (isDark) Color(0xFF3A1D22) else Color(0xFFFDECEA),
            if (isDark) Color(0xFFFFB4AB) else Color(0xFFB71C1C),
            "Cancelled"
        )
        else -> Triple(
            if (isDark) Color(0xFF382A1D) else Color(0xFFFFF3E0),
            if (isDark) Color(0xFFFFCC80) else Color(0xFFE65100),
            "Expired"
        )
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .shadow(elevation = 1.5.dp, shape = RoundedCornerShape(18.dp))
            .clip(RoundedCornerShape(18.dp))
            .background(cardBg)
            .border(1.dp, cardBorder, RoundedCornerShape(18.dp))
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = item.doctor_name.ifBlank { "Attending Doctor" },
                    fontFamily = InterFontFamily,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                )
                Text(
                    text = item.hospital_name.ifBlank { "Clinic" },
                    fontFamily = InterFontFamily,
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(badgeBg)
                    .padding(horizontal = 10.dp, vertical = 4.dp)
            ) {
                Text(
                    text = statusLabel,
                    fontFamily = InterFontFamily,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = badgeText
                )
            }
        }

        Text(
            text = "Issued: ${formatUtcTimestamp(item.created_at)} · Expires: ${formatUtcTimestamp(item.expires_at)}",
            fontFamily = InterFontFamily,
            fontSize = 11.5.sp,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        // Verification code visibility (only shown when explicitly present; never reconstructed from hash)
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(12.dp))
                .background(accentBg)
                .padding(10.dp)
        ) {
            if (!item.verification_code.isNullOrBlank()) {
                Text(
                    text = "Verification Code: ${item.verification_code}",
                    fontFamily = InterFontFamily,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                )
            } else {
                Text(
                    text = "Verification code is provided once at issuance by your doctor (not stored in plain text).",
                    fontFamily = InterFontFamily,
                    fontSize = 11.5.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        if (!item.diagnosis_note.isNullOrBlank()) {
            Text(
                text = "Diagnosis: ${item.diagnosis_note}",
                fontFamily = InterFontFamily,
                fontSize = 12.5.sp,
                fontWeight = FontWeight.Medium,
                color = MaterialTheme.colorScheme.onSurface
            )
        }

        if (!item.doctor_instructions.isNullOrBlank()) {
            Text(
                text = "Instructions: ${item.doctor_instructions}",
                fontFamily = InterFontFamily,
                fontSize = 12.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        if (item.medicines.isNotEmpty()) {
            Text(
                text = "Medicines",
                fontFamily = InterFontFamily,
                fontSize = 12.5.sp,
                fontWeight = FontWeight.Bold,
                color = if (isDark) Color(0xFFD4B3DC) else MomoraPurpleDark
            )
            item.medicines.forEach { med ->
                val strengthPart = if (!med.strength.isNullOrBlank()) " (${med.strength})" else ""
                val qtyPart = if (!med.quantity.isNullOrBlank()) " · Qty: ${med.quantity}" else ""
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (isDark) Color(0xFF17131C) else Color(0xFFFAF7FC))
                        .padding(10.dp)
                ) {
                    Text(
                        text = "• ${med.medicine_name}$strengthPart",
                        fontFamily = InterFontFamily,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Text(
                        text = "${med.dosage} · ${med.frequency} · ${med.duration}$qtyPart",
                        fontFamily = InterFontFamily,
                        fontSize = 11.5.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (!med.instructions.isNullOrBlank()) {
                        Text(
                            text = med.instructions,
                            fontFamily = InterFontFamily,
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }

        if (normStatus == "dispensed" && (!item.pharmacy_name.isNullOrBlank() || !item.dispensed_at.isNullOrBlank())) {
            Text(
                text = "Dispensed at ${item.pharmacy_name ?: "Pharmacy"} by ${item.pharmacist_name ?: "Pharmacist"} on ${formatUtcTimestamp(item.dispensed_at)}",
                fontFamily = InterFontFamily,
                fontSize = 11.5.sp,
                fontWeight = FontWeight.Medium,
                color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
            )
        }
    }
}
