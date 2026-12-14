package com.example.SIMATS.data.model

data class MaternalMlPredictionRequest(
    val age: Double,
    val systolic_bp: Double,
    val diastolic_bp: Double,
    val blood_sugar: Double,
    val body_temp: Double,
    val heart_rate: Double
)

data class MaternalMlPredictionResponse(
    val success: Boolean = false,
    val model: String = "Momora Maternal Risk Classifier",
    val estimated_category: String = "",
    val probabilities: Map<String, Double> = emptyMap(),
    val notice: String? = null,
    val message: String? = null,
    val error_code: String? = null
)
