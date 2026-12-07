import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Copy, Pill, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorBanner,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '@/components'
import { useToast } from '@/hooks'
import { doctorService, eprescriptionService } from '@/services'
import type {
  AssignedPatientItem,
  IssuePrescriptionResponse,
  PrescriptionMedicineRequest,
} from '@/types'
import { getErrorMessage } from '@/utils'

function createEmptyMedicine(): PrescriptionMedicineRequest {
  return {
    medicine_name: '',
    strength: '',
    dosage: '',
    frequency: 'Once daily',
    duration: '14 days',
    quantity: '14 tablets',
    instructions: '',
  }
}

export function IssuePrescriptionPage() {
  const { showToast } = useToast()
  const [searchParams] = useSearchParams()
  const preselectedPatientId = searchParams.get('patientId') || ''

  const [patients, setPatients] = useState<AssignedPatientItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [patientUserId, setPatientUserId] = useState(preselectedPatientId)
  const [diagnosisNote, setDiagnosisNote] = useState('')
  const [doctorInstructions, setDoctorInstructions] = useState('')
  const [medicines, setMedicines] = useState<PrescriptionMedicineRequest[]>([
    createEmptyMedicine(),
  ])
  const [formError, setFormError] = useState<string | null>(null)
  const [isIssuing, setIsIssuing] = useState(false)

  const [issuedResult, setIssuedResult] = useState<IssuePrescriptionResponse | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)

  useEffect(() => {
    let active = true
    doctorService
      .getAssignedPatients(1, 100)
      .then((res) => {
        if (!active) return
        if (res.success && Array.isArray(res.data)) {
          setPatients(res.data)
          if (!preselectedPatientId && res.data.length > 0) {
            setPatientUserId(res.data[0].id)
          }
          setErrorMessage(null)
        } else {
          setErrorMessage(res.message || 'Unable to load assigned patients.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch assigned patients.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [preselectedPatientId])

  const updateMedicine = (idx: number, patch: Partial<PrescriptionMedicineRequest>) => {
    setFormError(null)
    setMedicines((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)))
  }

  const addMedicine = () => {
    setMedicines((prev) => [...prev, createEmptyMedicine()])
  }

  const removeMedicine = (idx: number) => {
    if (medicines.length <= 1) return
    setMedicines((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const targetPatientId = Number(patientUserId)
    if (!Number.isInteger(targetPatientId) || targetPatientId <= 0) {
      setFormError('Select an assigned patient for this prescription.')
      return
    }
    if (!diagnosisNote.trim()) {
      setFormError('Diagnosis or clinical indication is required.')
      return
    }

    for (let i = 0; i < medicines.length; i++) {
      const m = medicines[i]
      if (!m.medicine_name.trim() || !m.dosage.trim() || !m.frequency.trim() || !m.duration.trim()) {
        setFormError(
          `Medicine #${i + 1}: Medicine name, dosage, frequency, and duration are required.`,
        )
        return
      }
    }

    setFormError(null)
    setIsIssuing(true)
    try {
      const response = await eprescriptionService.issue({
        patient_user_id: targetPatientId,
        diagnosis_note: diagnosisNote.trim(),
        doctor_instructions: doctorInstructions.trim(),
        medicines: medicines.map((m) => ({
          medicine_name: m.medicine_name.trim(),
          strength: m.strength?.trim() || undefined,
          dosage: m.dosage.trim(),
          frequency: m.frequency.trim(),
          duration: m.duration.trim(),
          quantity: m.quantity?.trim() || undefined,
          instructions: m.instructions?.trim() || undefined,
        })),
      })

      if (response.success) {
        setIssuedResult(response)
        setCopiedCode(false)
        setDiagnosisNote('')
        setDoctorInstructions('')
        setMedicines([createEmptyMedicine()])
        showToast({
          tone: 'success',
          title: 'E-Prescription issued',
          description: `Generated verification code ${response.verification_code || ''}.`,
        })
      } else {
        setFormError(response.message || 'Could not issue e-prescription.')
      }
    } catch (error) {
      setFormError(getErrorMessage(error, 'Failed to issue digital prescription.'))
    } finally {
      setIsIssuing(false)
    }
  }

  const handleCopyCode = async () => {
    const code = issuedResult?.verification_code
    if (!code) return
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(true)
      showToast({
        tone: 'success',
        title: 'Verification code copied',
        description: `${code} copied to clipboard.`,
      })
    } catch {
      showToast({
        tone: 'info',
        title: 'Copy manually',
        description: `Code: ${code}`,
      })
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Digital Pharmacy"
        title="Issue E-Prescription"
        subtitle="Create a SHA-256 verified digital prescription with one-time pharmacy verification code (valid for 15 minutes)."
        actions={
          <Link to="/doctor/patients">
            <Button size="sm" variant="secondary">
              Patient Directory
            </Button>
          </Link>
        }
      />

      {errorMessage && <ErrorBanner message={errorMessage} />}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        <Card className="space-y-4">
          <CardHeader
            title="Patient & Clinical Assessment"
            subtitle="Select an assigned patient and clinical diagnosis"
            action={<Badge tone="purple"><ShieldCheck className="mr-1 h-3.5 w-3.5" />SHA-256 Verified</Badge>}
          />

          <Select
            label="Assigned Patient"
            value={patientUserId}
            onChange={(e) => setPatientUserId(e.target.value)}
            options={
              patients.length > 0
                ? patients.map((p) => ({
                    label: `${p.name} (${p.patientIdText} · ${p.gestationalAge})`,
                    value: p.id,
                  }))
                : [{ label: 'No assigned patients found', value: '' }]
            }
            required
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Textarea
              label="Diagnosis / Indication"
              value={diagnosisNote}
              onChange={(e) => setDiagnosisNote(e.target.value)}
              placeholder="e.g., Mild antenatal iron deficiency anemia (2nd trimester)"
              rows={3}
              required
            />
            <Textarea
              label="General Clinician Instructions"
              value={doctorInstructions}
              onChange={(e) => setDoctorInstructions(e.target.value)}
              placeholder="e.g., Avoid dairy or calcium tablets within 2 hours of iron supplement."
              rows={3}
            />
          </div>
        </Card>

        <Card className="space-y-4">
          <CardHeader
            title="Prescribed Medicines"
            subtitle="Add one or more pregnancy-safe medications"
            action={
              <Button type="button" size="sm" variant="secondary" leftIcon={<Plus className="h-4 w-4" />} onClick={addMedicine}>
                Add Medicine
              </Button>
            }
          />

          <div className="space-y-4">
            {medicines.map((med, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-2xl border border-momora-border-subtle bg-momora-surface-subtle/40 p-4 dark:border-[#342a3d] dark:bg-[#221c29]"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-momora-purple dark:text-[#d4b3dc]">
                    <Pill className="h-3.5 w-3.5" />
                    Medicine #{idx + 1}
                  </span>
                  {medicines.length > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => removeMedicine(idx)}
                      aria-label={`Remove medicine ${idx + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#b71c1c] dark:text-[#f87171]" />
                    </Button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Input
                    label="Medicine Name"
                    value={med.medicine_name}
                    onChange={(e) => updateMedicine(idx, { medicine_name: e.target.value })}
                    placeholder="e.g., Ferrous Sulfate"
                    required
                  />
                  <Input
                    label="Strength (Optional)"
                    value={med.strength || ''}
                    onChange={(e) => updateMedicine(idx, { strength: e.target.value })}
                    placeholder="e.g., 325 mg"
                  />
                  <Input
                    label="Dosage"
                    value={med.dosage}
                    onChange={(e) => updateMedicine(idx, { dosage: e.target.value })}
                    placeholder="e.g., 1 tablet"
                    required
                  />
                  <Input
                    label="Frequency"
                    value={med.frequency}
                    onChange={(e) => updateMedicine(idx, { frequency: e.target.value })}
                    placeholder="e.g., Once daily"
                    required
                  />
                  <Input
                    label="Duration"
                    value={med.duration}
                    onChange={(e) => updateMedicine(idx, { duration: e.target.value })}
                    placeholder="e.g., 30 days"
                    required
                  />
                  <Input
                    label="Quantity (Optional)"
                    value={med.quantity || ''}
                    onChange={(e) => updateMedicine(idx, { quantity: e.target.value })}
                    placeholder="e.g., 30 tablets"
                  />
                </div>

                <Input
                  label="Medicine-Specific Instructions (Optional)"
                  value={med.instructions || ''}
                  onChange={(e) => updateMedicine(idx, { instructions: e.target.value })}
                  placeholder="e.g., Take after breakfast with orange juice"
                />
              </div>
            ))}
          </div>

          {formError && <ErrorBanner message={formError} />}

          <div className="flex justify-end gap-3 border-t border-momora-border-subtle pt-4 dark:border-[#2e2536]">
            <Button
              type="submit"
              isLoading={isIssuing}
              disabled={patients.length === 0}
              leftIcon={isIssuing ? undefined : <Pill className="h-4 w-4" />}
            >
              Issue Verified E-Prescription
            </Button>
          </div>
        </Card>
      </form>

      {/* One-time Issuance Code Modal */}
      <Modal
        isOpen={Boolean(issuedResult)}
        onClose={() => setIssuedResult(null)}
        title="E-Prescription Issued"
        subtitle="Share this one-time verification code directly with the patient or dispensing pharmacist"
      >
        {issuedResult && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#d6ebdf] bg-[#f4fbf7] p-5 text-center dark:border-[#244333] dark:bg-[#192821]">
              <p className="text-xs font-bold tracking-wider text-[#2e6f4e] uppercase dark:text-[#8fd4ae]">
                One-Time Verification Code
              </p>
              <p className="mt-2 font-mono text-3xl font-bold tracking-widest text-momora-purple-text dark:text-[#ede7ef]">
                {issuedResult.verification_code || 'ISSUED'}
              </p>
              {issuedResult.expires_at && (
                <p className="mt-2 text-xs text-momora-muted dark:text-[#b4a7be]">
                  Expires at: {issuedResult.expires_at}
                </p>
              )}
            </div>

            <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
              For security, only a SHA-256 hash of this verification code is stored in the database. This code will not be retrievable again after closing this window.
            </p>

            <div className="flex justify-end gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                onClick={() => void handleCopyCode()}
              >
                {copiedCode ? 'Copied' : 'Copy Code'}
              </Button>
              <Button size="sm" onClick={() => setIssuedResult(null)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
