package com.example.SIMATS.ui.eprescription

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.widget.Toast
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
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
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
fun DoctorEPrescriptionScreen(
    viewModel: DoctorEPrescriptionViewModel,
    onNavigateBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val uiState by viewModel.uiState.collectAsState()
    val context = LocalContext.current
    val isDark = ThemeManager.isDarkTheme()
    val scrollState = rememberScrollState()
    var patientDropdownExpanded by remember { mutableStateOf(false) }

    val cardBg = if (isDark) Color(0xFF1E1A24) else Color.White
    val cardBorder = if (isDark) Color(0xFF382E40) else Color(0xFFEADBEE)
    val accentBg = if (isDark) Color(0xFF281E32) else Color(0xFFF4ECF8)

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(if (isDark) Color(0xFF141218) else MomoraScreenBackground)
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        EPrescriptionTopBar(
            title = "Issue E-Prescription",
            subtitle = "Create a verified digital prescription",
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
            // Backend confirmation & verification code card (only shown when backend confirms 201)
            val issued = uiState.issuedResult
            if (issued != null && issued.success) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .shadow(elevation = 2.dp, shape = RoundedCornerShape(18.dp))
                        .clip(RoundedCornerShape(18.dp))
                        .background(if (isDark) Color(0xFF1B2E24) else MomoraMintBadgeBg)
                        .border(1.dp, if (isDark) Color(0xFF2D5340) else Color(0xFFB7E4CE), RoundedCornerShape(18.dp))
                        .padding(16.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = issued.message ?: "Prescription created successfully",
                            fontFamily = InterFontFamily,
                            fontSize = 14.5.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (isDark) Color(0xFF9EE6BF) else MomoraMintBadgeText
                        )

                        Text(
                            text = "Share this one-time verification code with the patient. For security, the backend only stores its SHA-256 hash.",
                            fontFamily = InterFontFamily,
                            fontSize = 12.sp,
                            color = if (isDark) Color(0xFFD5EDE0) else Color(0xFF255941)
                        )

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(if (isDark) Color(0xFF13221A) else Color.White)
                                .padding(horizontal = 14.dp, vertical = 12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(
                                    text = "VERIFICATION CODE",
                                    fontFamily = InterFontFamily,
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                Text(
                                    text = issued.verification_code ?: "Unavailable",
                                    fontFamily = InterFontFamily,
                                    fontSize = 20.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isDark) Color(0xFFEDE7EF) else MomoraPurpleDark
                                )
                            }

                            if (!issued.verification_code.isNullOrBlank()) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(50))
                                        .background(MomoraPurplePrimary)
                                        .clickable {
                                            val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                                            cm?.setPrimaryClip(ClipData.newPlainText("Verification Code", issued.verification_code))
                                            Toast.makeText(context, "Verification code copied", Toast.LENGTH_SHORT).show()
                                        }
                                        .padding(horizontal = 14.dp, vertical = 7.dp)
                                ) {
                                    Text(
                                        text = "Copy",
                                        fontFamily = InterFontFamily,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = Color.White
                                    )
                                }
                            }
                        }

                        Text(
                            text = "Prescription #${issued.prescription_id ?: "-"} · Expires: ${formatUtcTimestamp(issued.expires_at)}",
                            fontFamily = InterFontFamily,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                            color = if (isDark) Color(0xFFD5EDE0) else Color(0xFF255941)
                        )

                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(42.dp)
                                .clip(RoundedCornerShape(50))
                                .background(if (isDark) Color(0xFF281E32) else Color.White)
                                .border(1.dp, cardBorder, RoundedCornerShape(50))
                                .clickable { viewModel.resetForNewPrescription() },
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "Issue another prescription",
                                fontFamily = InterFontFamily,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isDark) Color(0xFFD4B3DC) else MomoraPurpleDark
                            )
                        }
                    }
                }
            }

            // Patient selector card
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .shadow(elevation = 1.dp, shape = RoundedCornerShape(18.dp))
                    .clip(RoundedCornerShape(18.dp))
                    .background(cardBg)
                    .border(1.dp, cardBorder, RoundedCornerShape(18.dp))
                    .padding(14.dp)
            ) {
                Text(
                    text = "Assigned Patient *",
                    fontFamily = InterFontFamily,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(8.dp))

                if (uiState.isLoadingPatients) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp, color = MomoraPurplePrimary)
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = "Loading assigned patients...",
                            fontFamily = InterFontFamily,
                            fontSize = 12.5.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                } else {
                    Box {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(accentBg)
                                .border(1.dp, cardBorder, RoundedCornerShape(12.dp))
                                .clickable(enabled = uiState.patients.isNotEmpty()) {
                                    patientDropdownExpanded = true
                                }
                                .padding(horizontal = 14.dp, vertical = 12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            val selected = uiState.selectedPatient
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = selected?.name ?: if (uiState.patients.isEmpty()) "No assigned patients found" else "Select patient",
                                    fontFamily = InterFontFamily,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.onSurface
                                )
                                if (selected != null) {
                                    Text(
                                        text = "${selected.patientIdText} · ${selected.gestationalAge}",
                                        fontFamily = InterFontFamily,
                                        fontSize = 11.5.sp,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                            }
                            Text(
                                text = "▼",
                                fontSize = 12.sp,
                                color = MomoraPurplePrimary
                            )
                        }

                        DropdownMenu(
                            expanded = patientDropdownExpanded,
                            onDismissRequest = { patientDropdownExpanded = false }
                        ) {
                            uiState.patients.forEach { patient ->
                                DropdownMenuItem(
                                    text = {
                                        Column {
                                            Text(
                                                text = patient.name,
                                                fontFamily = InterFontFamily,
                                                fontWeight = FontWeight.SemiBold,
                                                fontSize = 13.5.sp
                                            )
                                            Text(
                                                text = "${patient.patientIdText} · ${patient.gestationalAge}",
                                                fontFamily = InterFontFamily,
                                                fontSize = 11.sp,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }
                                    },
                                    onClick = {
                                        viewModel.selectPatient(patient)
                                        patientDropdownExpanded = false
                                    }
                                )
                            }
                        }
                    }
                }
            }

            // Diagnosis & doctor instructions card
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .shadow(elevation = 1.dp, shape = RoundedCornerShape(18.dp))
                    .clip(RoundedCornerShape(18.dp))
                    .background(cardBg)
                    .border(1.dp, cardBorder, RoundedCornerShape(18.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    text = "Clinical Details",
                    fontFamily = InterFontFamily,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface
                )

                RxInputField(
                    label = "Diagnosis note",
                    value = uiState.diagnosisNote,
                    placeholder = "e.g., Mild pregnancy anemia / prenatal supplementation",
                    onValueChange = viewModel::updateDiagnosisNote,
                    singleLine = false
                )

                RxInputField(
                    label = "Doctor instructions",
                    value = uiState.doctorInstructions,
                    placeholder = "e.g., Take after meals and maintain hydration",
                    onValueChange = viewModel::updateDoctorInstructions,
                    singleLine = false
                )
            }

            // Medicines list
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Medicines (${uiState.medicines.size})",
                    fontFamily = InterFontFamily,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface
                )

                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(accentBg)
                        .border(1.dp, cardBorder, RoundedCornerShape(50))
                        .clickable { viewModel.addMedicineRow() }
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = "+ Add medicine",
                        fontFamily = InterFontFamily,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isDark) Color(0xFFD4B3DC) else MomoraPurplePrimary
                    )
                }
            }

            uiState.medicines.forEachIndexed { index, med ->
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .shadow(elevation = 1.dp, shape = RoundedCornerShape(18.dp))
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
                        Text(
                            text = "Medicine #${index + 1}",
                            fontFamily = InterFontFamily,
                            fontSize = 13.5.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (isDark) Color(0xFFD4B3DC) else MomoraPurpleDark
                        )

                        if (uiState.medicines.size > 1) {
                            Text(
                                text = "Remove",
                                fontFamily = InterFontFamily,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = Color(0xFFC62828),
                                modifier = Modifier.clickable { viewModel.removeMedicineRow(med.localId) }
                            )
                        }
                    }

                    RxInputField(
                        label = "Medicine name *",
                        value = med.medicineName,
                        placeholder = "e.g., Ferrous Sulfate / Folic Acid",
                        onValueChange = { v -> viewModel.updateMedicineField(med.localId) { it.copy(medicineName = v) } }
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        RxInputField(
                            label = "Strength",
                            value = med.strength,
                            placeholder = "500 mg",
                            onValueChange = { v -> viewModel.updateMedicineField(med.localId) { it.copy(strength = v) } },
                            modifier = Modifier.weight(1f)
                        )
                        RxInputField(
                            label = "Dosage *",
                            value = med.dosage,
                            placeholder = "1 tablet",
                            onValueChange = { v -> viewModel.updateMedicineField(med.localId) { it.copy(dosage = v) } },
                            modifier = Modifier.weight(1f)
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        RxInputField(
                            label = "Frequency *",
                            value = med.frequency,
                            placeholder = "Once daily",
                            onValueChange = { v -> viewModel.updateMedicineField(med.localId) { it.copy(frequency = v) } },
                            modifier = Modifier.weight(1f)
                        )
                        RxInputField(
                            label = "Duration *",
                            value = med.duration,
                            placeholder = "30 days",
                            onValueChange = { v -> viewModel.updateMedicineField(med.localId) { it.copy(duration = v) } },
                            modifier = Modifier.weight(1f)
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        RxInputField(
                            label = "Quantity",
                            value = med.quantity,
                            placeholder = "30 tablets",
                            onValueChange = { v -> viewModel.updateMedicineField(med.localId) { it.copy(quantity = v) } },
                            modifier = Modifier.weight(1f)
                        )
                        RxInputField(
                            label = "Item instructions",
                            value = med.instructions,
                            placeholder = "After lunch",
                            onValueChange = { v -> viewModel.updateMedicineField(med.localId) { it.copy(instructions = v) } },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }

            if (!uiState.errorMessage.isNullOrBlank()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (isDark) Color(0xFF3A1D22) else Color(0xFFFDECEA))
                        .border(1.dp, if (isDark) Color(0xFF5D2D35) else Color(0xFFF5C6CB), RoundedCornerShape(12.dp))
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

            // Issue prescription submit button
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
                    .clip(RoundedCornerShape(50))
                    .background(if (uiState.isSubmitting) MomoraPurplePrimary.copy(alpha = 0.65f) else MomoraPurplePrimary)
                    .clickable(enabled = !uiState.isSubmitting) { viewModel.submitPrescription() },
                contentAlignment = Alignment.Center
            ) {
                if (uiState.isSubmitting) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp, color = Color.White)
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = "Issuing E-Prescription...",
                            fontFamily = InterFontFamily,
                            fontSize = 14.5.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                } else {
                    Text(
                        text = "Issue E-Prescription",
                        fontFamily = InterFontFamily,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                }
            }

            Spacer(modifier = Modifier.height(16.dp))
        }
    }
}

@Composable
internal fun RxInputField(
    label: String,
    value: String,
    placeholder: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    singleLine: Boolean = true
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Text(
            text = label,
            fontFamily = InterFontFamily,
            fontSize = 11.5.sp,
            fontWeight = FontWeight.SemiBold,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(modifier = Modifier.height(4.dp))
        OutlinedTextField(
            value = value,
            onValueChange = onValueChange,
            placeholder = {
                Text(
                    text = placeholder,
                    fontFamily = InterFontFamily,
                    fontSize = 12.5.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.65f)
                )
            },
            singleLine = singleLine,
            shape = RoundedCornerShape(12.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = MomoraPurplePrimary,
                unfocusedBorderColor = MaterialTheme.colorScheme.outlineVariant
            ),
            modifier = Modifier.fillMaxWidth()
        )
    }
}
