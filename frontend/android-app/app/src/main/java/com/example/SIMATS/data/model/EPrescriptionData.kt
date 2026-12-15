package com.example.SIMATS.data.model

data class PrescriptionMedicineRequest(
    val medicine_name: String,
    val strength: String = "",
    val dosage: String,
    val frequency: String,
    val duration: String,
    val quantity: String = "",
    val instructions: String = ""
)

data class IssuePrescriptionRequest(
    val patient_user_id: Int,
    val diagnosis_note: String,
    val doctor_instructions: String,
    val medicines: List<PrescriptionMedicineRequest>
)

data class IssuePrescriptionResponse(
    val success: Boolean = false,
    val message: String? = null,
    val prescription_id: Int? = null,
    val verification_code: String? = null,
    val expires_at: String? = null
)

data class PrescriptionMedicineItem(
    val item_id: Int? = null,
    val medicine_name: String = "",
    val strength: String? = null,
    val dosage: String = "",
    val frequency: String = "",
    val duration: String = "",
    val quantity: String? = null,
    val instructions: String? = null
)

data class PatientPrescriptionItem(
    val prescription_id: Int = 0,
    val doctor_user_id: Int? = null,
    val patient_user_id: Int? = null,
    val doctor_name: String = "",
    val hospital_name: String = "",
    val diagnosis_note: String? = null,
    val doctor_instructions: String? = null,
    val status: String = "issued",
    val verification_code: String? = null,
    val expires_at: String? = null,
    val dispensed_at: String? = null,
    val pharmacy_name: String? = null,
    val pharmacist_name: String? = null,
    val created_at: String? = null,
    val medicines: List<PrescriptionMedicineItem> = emptyList()
)

data class VerifyPrescriptionResponse(
    val success: Boolean = false,
    val message: String? = null,
    val doctor_name: String? = null,
    val hospital_name: String? = null,
    val diagnosis_note: String? = null,
    val doctor_instructions: String? = null,
    val expires_at: String? = null,
    val medicines: List<PrescriptionMedicineItem> = emptyList()
)

data class DispensePrescriptionResponse(
    val success: Boolean = false,
    val message: String? = null
)
