package com.example.SIMATS.ui.maternalml

import com.example.SIMATS.data.model.MaternalMlPredictionResponse

enum class MaternalMlFieldKey {
    AGE,
    SYSTOLIC_BP,
    DIASTOLIC_BP,
    BLOOD_SUGAR,
    BODY_TEMP,
    HEART_RATE
}

data class MaternalMlFieldSpec(
    val key: MaternalMlFieldKey,
    val label: String,
    val shortName: String,
    val placeholder: String,
    val hint: String,
    val minExclusive: Double,
    val maxInclusive: Double,
    val isInteger: Boolean = false
)

val MATERNAL_ML_FIELD_SPECS: List<MaternalMlFieldSpec> = listOf(
    MaternalMlFieldSpec(
        key = MaternalMlFieldKey.AGE,
        label = "Age (years)",
        shortName = "Age",
        placeholder = "e.g. 28",
        hint = "Enter age between 1 and 120 years",
        minExclusive = 0.0,
        maxInclusive = 120.0,
        isInteger = true
    ),
    MaternalMlFieldSpec(
        key = MaternalMlFieldKey.SYSTOLIC_BP,
        label = "Systolic BP (mmHg)",
        shortName = "Systolic BP",
        placeholder = "e.g. 120",
        hint = "Upper blood pressure reading (1–300 mmHg)",
        minExclusive = 0.0,
        maxInclusive = 300.0
    ),
    MaternalMlFieldSpec(
        key = MaternalMlFieldKey.DIASTOLIC_BP,
        label = "Diastolic BP (mmHg)",
        shortName = "Diastolic BP",
        placeholder = "e.g. 80",
        hint = "Lower blood pressure reading (1–200 mmHg)",
        minExclusive = 0.0,
        maxInclusive = 200.0
    ),
    MaternalMlFieldSpec(
        key = MaternalMlFieldKey.BLOOD_SUGAR,
        label = "Blood Sugar (mmol/L)",
        shortName = "Blood Sugar",
        placeholder = "e.g. 7.0",
        hint = "Blood glucose level (0.1–100 mmol/L)",
        minExclusive = 0.0,
        maxInclusive = 100.0
    ),
    MaternalMlFieldSpec(
        key = MaternalMlFieldKey.BODY_TEMP,
        label = "Body Temperature (°F)",
        shortName = "Body Temperature",
        placeholder = "e.g. 98.0",
        hint = "Body temperature reading (up to 120)",
        minExclusive = 0.0,
        maxInclusive = 120.0
    ),
    MaternalMlFieldSpec(
        key = MaternalMlFieldKey.HEART_RATE,
        label = "Heart Rate (bpm)",
        shortName = "Heart Rate",
        placeholder = "e.g. 76",
        hint = "Resting pulse rate (1–300 bpm)",
        minExclusive = 0.0,
        maxInclusive = 300.0
    )
)

const val MATERNAL_ML_EXPERIMENTAL_DISCLAIMER: String =
    "Experimental ML demonstration only. This result is not a medical diagnosis or clinically validated risk assessment. Consult a qualified healthcare professional."

data class MaternalMlAssessmentUiState(
    val values: Map<MaternalMlFieldKey, String> = MaternalMlFieldKey.entries.associateWith { "" },
    val fieldErrors: Map<MaternalMlFieldKey, String> = emptyMap(),
    val isSubmitting: Boolean = false,
    val apiError: String? = null,
    val result: MaternalMlPredictionResponse? = null,
    val statusMessage: String? = null
)
