import type {
  ApiDataResponse,
  DispensePrescriptionResponse,
  IssuePrescriptionRequest,
  IssuePrescriptionResponse,
  PatientPrescriptionItem,
  VerifyPrescriptionResponse,
} from '@/types'
import { apiGet, apiPostForm, apiPostJson } from './apiClient'

export const eprescriptionService = {
  issue(payload: IssuePrescriptionRequest): Promise<IssuePrescriptionResponse> {
    return apiPostJson<IssuePrescriptionResponse>('eprescription/issue.php', payload)
  },

  getPatientPrescriptions(): Promise<ApiDataResponse<PatientPrescriptionItem[]>> {
    return apiGet<ApiDataResponse<PatientPrescriptionItem[]>>(
      'eprescription/patient_prescriptions.php',
    )
  },

  verify(verificationCode: string): Promise<VerifyPrescriptionResponse> {
    return apiPostForm<VerifyPrescriptionResponse>('eprescription/verify.php', {
      verification_code: verificationCode.trim().toUpperCase(),
    })
  },

  dispense(payload: {
    verification_code: string
    pharmacy_name: string
    pharmacist_name: string
  }): Promise<DispensePrescriptionResponse> {
    return apiPostForm<DispensePrescriptionResponse>('eprescription/dispense.php', {
      verification_code: payload.verification_code.trim().toUpperCase(),
      pharmacy_name: payload.pharmacy_name,
      pharmacist_name: payload.pharmacist_name,
    })
  },
}
