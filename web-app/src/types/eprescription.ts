export interface PrescriptionMedicineRequest {
  medicine_name: string
  strength?: string
  dosage: string
  frequency: string
  duration: string
  quantity?: string
  instructions?: string
}

export interface IssuePrescriptionRequest {
  patient_user_id: number
  diagnosis_note: string
  doctor_instructions: string
  medicines: PrescriptionMedicineRequest[]
}

export interface IssuePrescriptionResponse {
  success: boolean
  message?: string | null
  prescription_id?: number | null
  verification_code?: string | null
  expires_at?: string | null
}

export interface PrescriptionMedicineItem {
  item_id?: number | null
  medicine_name: string
  strength?: string | null
  dosage: string
  frequency: string
  duration: string
  quantity?: string | null
  instructions?: string | null
}

export interface PatientPrescriptionItem {
  prescription_id: number
  doctor_user_id?: number | null
  patient_user_id?: number | null
  doctor_name: string
  hospital_name: string
  diagnosis_note?: string | null
  doctor_instructions?: string | null
  status: 'issued' | 'dispensed' | 'expired' | 'cancelled' | string
  verification_code?: string | null
  expires_at?: string | null
  dispensed_at?: string | null
  pharmacy_name?: string | null
  pharmacist_name?: string | null
  created_at?: string | null
  medicines: PrescriptionMedicineItem[]
}

export interface VerifyPrescriptionResponse {
  success: boolean
  message?: string | null
  doctor_name?: string | null
  hospital_name?: string | null
  diagnosis_note?: string | null
  doctor_instructions?: string | null
  expires_at?: string | null
  medicines?: PrescriptionMedicineItem[]
}

export interface DispensePrescriptionResponse {
  success: boolean
  message?: string | null
}
