package com.example.SIMATS.ui.eprescription

import com.example.SIMATS.data.model.PatientPrescriptionItem
import com.example.SIMATS.data.model.PrescriptionMedicineItem
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PatientEPrescriptionsViewModelTest {

    // Fixed UTC reference: 2026-12-04T12:00:00Z
    private val referenceNowMs = parseUtcTimestampMillis("2026-12-04T12:00:00Z")!!

    private fun samplePrescription(
        id: Int,
        status: String,
        expiresAt: String?,
        pharmacyName: String? = null,
        pharmacistName: String? = null,
        dispensedAt: String? = null
    ) = PatientPrescriptionItem(
        prescription_id = id,
        doctor_name = "Dr. Amelia Chen",
        hospital_name = "Willow Maternity Clinic",
        diagnosis_note = "Mild iron deficiency",
        doctor_instructions = "Take after breakfast",
        status = status,
        expires_at = expiresAt,
        pharmacy_name = pharmacyName,
        pharmacist_name = pharmacistName,
        dispensed_at = dispensedAt,
        created_at = "2026-12-01T09:00:00Z",
        medicines = listOf(
            PrescriptionMedicineItem(
                item_id = id * 10,
                medicine_name = "Ferrous Sulfate",
                strength = "325 mg",
                dosage = "1 tablet",
                frequency = "Once daily",
                duration = "30 days",
                quantity = "30 tablets",
                instructions = "Avoid taking with tea"
            )
        )
    )

    @Test
    fun parseUtcTimestampMillis_parsesIsoAndSqlUtcFormats() {
        val iso = parseUtcTimestampMillis("2026-12-04T12:00:00Z")
        val isoMs = parseUtcTimestampMillis("2026-12-04T12:00:00.000Z")
        val sql = parseUtcTimestampMillis("2026-12-04 12:00:00")

        assertNotNull(iso)
        assertEquals(iso, isoMs)
        assertEquals(iso, sql)
    }

    @Test
    fun activeRule_keepsIssuedWithFutureExpiryAndMovesExpiredIssuedToHistory() {
        val activeIssued = samplePrescription(
            id = 1,
            status = "issued",
            expiresAt = "2026-12-10T12:00:00Z"
        )
        val expiredByTimeIssued = samplePrescription(
            id = 2,
            status = "issued",
            expiresAt = "2026-12-04T11:59:59Z"
        )
        val boundaryExpiredIssued = samplePrescription(
            id = 3,
            status = "issued",
            expiresAt = "2026-12-04T12:00:00Z"
        )

        assertEquals("issued", resolveEffectivePrescriptionStatus(activeIssued, referenceNowMs))
        assertTrue(isPrescriptionActive(activeIssued, referenceNowMs))

        assertEquals("expired", resolveEffectivePrescriptionStatus(expiredByTimeIssued, referenceNowMs))
        assertFalse(isPrescriptionActive(expiredByTimeIssued, referenceNowMs))

        assertEquals("expired", resolveEffectivePrescriptionStatus(boundaryExpiredIssued, referenceNowMs))
        assertFalse(isPrescriptionActive(boundaryExpiredIssued, referenceNowMs))
    }

    @Test
    fun partitionPrescriptions_placesDispensedExpiredAndCancelledInHistory() {
        val activeRx = samplePrescription(
            id = 10,
            status = "issued",
            expiresAt = "2026-12-20T00:00:00Z"
        )
        val expiredTimestampRx = samplePrescription(
            id = 11,
            status = "issued",
            expiresAt = "2026-12-03T00:00:00Z"
        )
        val explicitExpiredRx = samplePrescription(
            id = 12,
            status = "expired",
            expiresAt = "2026-12-02T00:00:00Z"
        )
        val dispensedRx = samplePrescription(
            id = 13,
            status = "dispensed",
            expiresAt = "2026-12-20T00:00:00Z",
            pharmacyName = "Care Pharmacy",
            pharmacistName = "R. Nair",
            dispensedAt = "2026-12-02T15:30:00Z"
        )
        val cancelledRx = samplePrescription(
            id = 14,
            status = "cancelled",
            expiresAt = "2026-12-20T00:00:00Z"
        )

        val (active, history) = partitionPrescriptions(
            listOf(activeRx, expiredTimestampRx, explicitExpiredRx, dispensedRx, cancelledRx),
            referenceNowMs
        )

        assertEquals(listOf(10), active.map { it.prescription_id })
        assertEquals(listOf(11, 12, 13, 14), history.map { it.prescription_id })
    }
}
