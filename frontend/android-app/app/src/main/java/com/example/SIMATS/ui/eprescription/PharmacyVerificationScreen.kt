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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import com.example.SIMATS.ui.theme.InterFontFamily
import com.example.SIMATS.ui.theme.MomoraMintBadgeBg
import com.example.SIMATS.ui.theme.MomoraMintBadgeText
import com.example.SIMATS.ui.theme.MomoraPurpleDark
import com.example.SIMATS.ui.theme.MomoraPurplePrimary
import com.example.SIMATS.ui.theme.MomoraScreenBackground
import com.example.SIMATS.ui.theme.ThemeManager

@Composable
fun PharmacyVerificationScreen(
    viewModel: PharmacyVerificationViewModel,
    onNavigateBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val uiState by viewModel.uiState.collectAsState()
    val isDark = ThemeManager.isDarkTheme()
    val scrollState = rememberScrollState()

    val cardBg = if (isDark) Color(0xFF1E1A24) else Color.White
    val cardBorder = if (isDark) Color(0xFF382E40) else Color(0xFFEADBEE)
    val subCardBg = if (isDark) Color(0xFF17131C) else Color(0xFFFAF7FC)
    val mutedText = if (isDark) Color(0xFF9E94A8) else Color(0xFF7D7584)

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(if (isDark) Color(0xFF141218) else MomoraScreenBackground)
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        EPrescriptionTopBar(
            title = "Pharmacy Verification",
            subtitle = "Verify code & dispense e-prescriptions",
            isDark = isDark,
            onBackClick = onNavigateBack
        )

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(scrollState)
                .padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Spacer(modifier = Modifier.height(2.dp))

            // Prominent Verification Code Input Card
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .shadow(elevation = 1.5.dp, shape = RoundedCornerShape(18.dp))
                    .clip(RoundedCornerShape(18.dp))
                    .background(cardBg)
                    .border(1.dp, cardBorder, RoundedCornerShape(18.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = "Verify Prescription Code",
                    fontFamily = InterFontFamily,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                )

                RxInputField(
                    label = "Verification code *",
                    value = uiState.verificationCode,
                    placeholder = "e.g., MOM-1A2B3C4D",
                    onValueChange = viewModel::updateVerificationCode
                )

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .clip(RoundedCornerShape(50))
                        .background(
                            if (uiState.isVerifying) MomoraPurplePrimary.copy(alpha = 0.65f)
                            else MomoraPurplePrimary
                        )
                        .clickable(enabled = !uiState.isVerifying && !uiState.isDispensing) {
                            viewModel.verifyCode()
                        },
                    contentAlignment = Alignment.Center
                ) {
                    if (uiState.isVerifying) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(16.dp),
                                strokeWidth = 2.dp,
                                color = Color.White
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "Verifying...",
                                fontFamily = InterFontFamily,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White
                            )
                        }
                    } else {
                        Text(
                            text = "Verify Prescription",
                            fontFamily = InterFontFamily,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }
            }

            if (!uiState.errorMessage.isNullOrBlank()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(if (isDark) Color(0xFF3A1D22) else Color(0xFFFDECEA))
                        .border(
                            1.dp,
                            if (isDark) Color(0xFF5D2D35) else Color(0xFFF5C6CB),
                            RoundedCornerShape(14.dp)
                        )
                        .padding(12.dp)
                ) {
                    Text(
                        text = uiState.errorMessage ?: "",
                        fontFamily = InterFontFamily,
                        fontSize = 12.5.sp,
                        color = if (isDark) Color(0xFFFFB4AB) else Color(0xFFB71C1C)
                    )
                }
            }

            // Dispensed confirmation banner (shown after dispense succeeds)
            if (!uiState.dispensedSuccessMessage.isNullOrBlank()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(if (isDark) Color(0xFF1B2E24) else MomoraMintBadgeBg)
                        .border(
                            1.dp,
                            if (isDark) Color(0xFF2D5340) else Color(0xFFB7E4CE),
                            RoundedCornerShape(18.dp)
                        )
                        .padding(16.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = uiState.dispensedSuccessMessage ?: "Prescription marked as dispensed",
                            fontFamily = InterFontFamily,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (isDark) Color(0xFF9EE6BF) else MomoraMintBadgeText
                        )
                        Text(
                            text = "Pharmacy: ${uiState.pharmacyName.trim()} · Pharmacist: ${uiState.pharmacistName.trim()}",
                            fontFamily = InterFontFamily,
                            fontSize = 12.sp,
                            color = if (isDark) Color(0xFFD5EDE0) else Color(0xFF255941)
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(42.dp)
                                .clip(RoundedCornerShape(50))
                                .background(if (isDark) Color(0xFF281E32) else Color.White)
                                .border(1.dp, cardBorder, RoundedCornerShape(50))
                                .clickable { viewModel.resetVerification() },
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "Verify another code",
                                fontFamily = InterFontFamily,
                                fontSize = 12.5.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFD4B3DC) else MomoraPurpleDark
                            )
                        }
                    }
                }
            }

            // Verified prescription details, medicines, and dispensing form (only shown after verification)
            val verified = uiState.verifiedPrescription
            if (verified != null && verified.success) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .shadow(elevation = 1.5.dp, shape = RoundedCornerShape(18.dp))
                        .clip(RoundedCornerShape(18.dp))
                        .background(cardBg)
                        .border(1.dp, cardBorder, RoundedCornerShape(18.dp))
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = verified.doctor_name?.takeIf { it.isNotBlank() } ?: "Attending Doctor",
                                fontFamily = InterFontFamily,
                                fontSize = 15.5.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                            )
                            Text(
                                text = verified.hospital_name?.takeIf { it.isNotBlank() } ?: "Clinic",
                                fontFamily = InterFontFamily,
                                fontSize = 12.sp,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }

                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .background(
                                    if (uiState.dispensedSuccessMessage == null) {
                                        if (isDark) Color(0xFF1D3328) else MomoraMintBadgeBg
                                    } else {
                                        if (isDark) Color(0xFF281E32) else Color(0xFFEDE4F5)
                                    }
                                )
                                .padding(horizontal = 11.dp, vertical = 4.dp)
                        ) {
                            Text(
                                text = if (uiState.dispensedSuccessMessage == null) "Valid" else "Dispensed",
                                fontFamily = InterFontFamily,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (uiState.dispensedSuccessMessage == null) {
                                    if (isDark) Color(0xFF88D4A8) else MomoraMintBadgeText
                                } else {
                                    if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                                }
                            )
                        }
                    }

                    Text(
                        text = "Expires: ${formatUtcTimestamp(verified.expires_at)}",
                        fontFamily = InterFontFamily,
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    if (!verified.diagnosis_note.isNullOrBlank() || !verified.doctor_instructions.isNullOrBlank()) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(subCardBg)
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            if (!verified.diagnosis_note.isNullOrBlank()) {
                                Text(
                                    text = "Diagnosis: ${verified.diagnosis_note}",
                                    fontFamily = InterFontFamily,
                                    fontSize = 12.5.sp,
                                    fontWeight = FontWeight.Medium,
                                    color = MaterialTheme.colorScheme.onSurface
                                )
                            }
                            if (!verified.doctor_instructions.isNullOrBlank()) {
                                Text(
                                    text = "Instructions: ${verified.doctor_instructions}",
                                    fontFamily = InterFontFamily,
                                    fontSize = 12.sp,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }

                    if (verified.medicines.isNotEmpty()) {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(
                                text = "Medicines (${verified.medicines.size})",
                                fontFamily = InterFontFamily,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFD4B3DC) else MomoraPurpleDark
                            )
                            verified.medicines.forEach { med ->
                                val strengthStr = if (!med.strength.isNullOrBlank()) " (${med.strength})" else ""
                                val qtyStr = if (!med.quantity.isNullOrBlank()) " · Qty: ${med.quantity}" else ""
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(subCardBg)
                                        .padding(11.dp),
                                    verticalArrangement = Arrangement.spacedBy(2.dp)
                                ) {
                                    Text(
                                        text = "${med.medicine_name}$strengthStr",
                                        fontFamily = InterFontFamily,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        color = MaterialTheme.colorScheme.onSurface
                                    )
                                    Text(
                                        text = "${med.dosage} · ${med.frequency} · ${med.duration}$qtyStr",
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
                    }

                    if (uiState.dispensedSuccessMessage.isNullOrBlank()) {
                        HorizontalDivider(color = cardBorder)

                        Text(
                            text = "Dispensing Details",
                            fontFamily = InterFontFamily,
                            fontSize = 13.5.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                        )

                        RxInputField(
                            label = "Pharmacy name *",
                            value = uiState.pharmacyName,
                            placeholder = "e.g., Willow Pharmacy",
                            onValueChange = viewModel::updatePharmacyName
                        )
                        RxInputField(
                            label = "Pharmacist name *",
                            value = uiState.pharmacistName,
                            placeholder = "e.g., Registered Pharmacist",
                            onValueChange = viewModel::updatePharmacistName
                        )

                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(48.dp)
                                .clip(RoundedCornerShape(50))
                                .background(
                                    if (uiState.isDispensing) Color(0xFF2E7D32).copy(alpha = 0.65f)
                                    else Color(0xFF2E7D32)
                                )
                                .clickable(enabled = !uiState.isDispensing) {
                                    viewModel.requestDispenseConfirmation()
                                },
                            contentAlignment = Alignment.Center
                        ) {
                            if (uiState.isDispensing) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    CircularProgressIndicator(
                                        modifier = Modifier.size(16.dp),
                                        strokeWidth = 2.dp,
                                        color = Color.White
                                    )
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        text = "Dispensing...",
                                        fontFamily = InterFontFamily,
                                        fontSize = 14.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = Color.White
                                    )
                                }
                            } else {
                                Text(
                                    text = "Confirm & Dispense",
                                    fontFamily = InterFontFamily,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.White
                                )
                            }
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(8.dp))
        }

        // Discreet bottom disclosure anchored cleanly at footer
        Text(
            text = "Demo mode — pharmacy authentication is not enabled yet.",
            fontFamily = InterFontFamily,
            fontSize = 11.sp,
            color = mutedText,
            textAlign = TextAlign.Center,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp, vertical = 10.dp)
        )
    }

    if (uiState.showDispenseConfirmDialog) {
        AlertDialog(
            onDismissRequest = { viewModel.dismissDispenseDialog() },
            title = { Text("Confirm Dispensing", fontWeight = FontWeight.Bold) },
            text = {
                Text(
                    "Mark verification code ${uiState.verificationCode.trim()} as dispensed by ${uiState.pharmacistName.trim()} at ${uiState.pharmacyName.trim()}? This action cannot be undone."
                )
            },
            confirmButton = {
                TextButton(onClick = { viewModel.confirmDispense() }) {
                    Text("Confirm Dispense", color = Color(0xFF2E7D32), fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { viewModel.dismissDispenseDialog() }) {
                    Text("Cancel")
                }
            }
        )
    }
}
