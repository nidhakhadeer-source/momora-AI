import { useState, type FormEvent } from 'react'
import { Building2, CheckCircle2, Pill, RotateCcw, SearchCheck, ShieldCheck } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorBanner,
  Input,
  PageHeader,
} from '@/components'
import { useToast } from '@/hooks'
import { eprescriptionService } from '@/services'
import type { VerifyPrescriptionResponse } from '@/types'
import { getErrorMessage, sanitizeDisplayText } from '@/utils'

function formatUtcTimestamp(raw?: string | null): string {
  if (!raw || !raw.trim()) return 'Not specified'
  const iso = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return raw
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function PharmacyVerificationPage() {
  const { showToast } = useToast()

  const [codeInput, setCodeInput] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [verifyError, setVerifyError] = useState<string | null>(null)
  const [verifiedData, setVerifiedData] = useState<VerifyPrescriptionResponse | null>(null)

  const [pharmacyName, setPharmacyName] = useState('')
  const [pharmacistName, setPharmacistName] = useState('')
  const [isDispensing, setIsDispensing] = useState(false)
  const [dispenseError, setDispenseError] = useState<string | null>(null)
  const [dispensedDone, setDispensedDone] = useState(false)

  const handleVerify = async (event: FormEvent) => {
    event.preventDefault()
    const normalized = codeInput.trim().toUpperCase()
    if (!normalized) {
      setVerifyError('Enter a verification code (e.g., MOM-A1B2C3D4).')
      return
    }
    setVerifyError(null)
    setDispenseError(null)
    setDispensedDone(false)
    setVerifiedData(null)
    setIsVerifying(true)

    try {
      const response = await eprescriptionService.verify(normalized)
      if (response.success) {
        setVerifiedData(response)
        showToast({
          tone: 'success',
          title: 'Code verified',
          description: 'Active e-prescription retrieved for dispensing.',
        })
      } else {
        setVerifyError(response.message || 'Verification failed.')
      }
    } catch (error) {
      setVerifyError(
        getErrorMessage(error, 'Invalid, expired, cancelled, or already dispensed code.'),
      )
    } finally {
      setIsVerifying(false)
    }
  }

  const handleDispense = async (event: FormEvent) => {
    event.preventDefault()
    if (!pharmacyName.trim() || !pharmacistName.trim()) {
      setDispenseError('Both Pharmacy Name and Pharmacist Name are required.')
      return
    }
    setDispenseError(null)
    setIsDispensing(true)

    try {
      const response = await eprescriptionService.dispense({
        verification_code: codeInput.trim().toUpperCase(),
        pharmacy_name: pharmacyName.trim(),
        pharmacist_name: pharmacistName.trim(),
      })

      if (response.success) {
        setDispensedDone(true)
        showToast({
          tone: 'success',
          title: 'Prescription dispensed',
          description: `${codeInput.trim().toUpperCase()} has been marked dispensed.`,
        })
      } else {
        setDispenseError(response.message || 'Could not dispense prescription.')
      }
    } catch (error) {
      setDispenseError(getErrorMessage(error, 'Unable to dispense e-prescription.'))
    } finally {
      setIsDispensing(false)
    }
  }

  const handleReset = () => {
    setCodeInput('')
    setVerifiedData(null)
    setVerifyError(null)
    setPharmacyName('')
    setPharmacistName('')
    setDispenseError(null)
    setDispensedDone(false)
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <PageHeader
        title="Pharmacy Verification"
        subtitle="Verify code & dispense e-prescriptions"
      />

      <Card className="space-y-5">
        <CardHeader
          title="Verify Prescription Code"
          action={<ShieldCheck className="h-5 w-5 text-momora-purple dark:text-[#d4b3dc]" />}
        />

        <form onSubmit={(e) => void handleVerify(e)} className="space-y-4" noValidate>
          <Input
            label="Verification Code"
            value={codeInput}
            onChange={(e) => {
              setCodeInput(e.target.value.toUpperCase())
              setVerifyError(null)
            }}
            placeholder="e.g., MOM-1A2B3C4D"
            required
          />

          {verifyError && <ErrorBanner message={verifyError} />}

          <div className="flex flex-wrap gap-2.5">
            <Button
              type="submit"
              fullWidth={!verifiedData && !codeInput}
              isLoading={isVerifying}
              leftIcon={isVerifying ? undefined : <SearchCheck className="h-4 w-4" />}
            >
              Verify Prescription
            </Button>
            {(verifiedData || codeInput) && (
              <Button
                type="button"
                variant="secondary"
                leftIcon={<RotateCcw className="h-4 w-4" />}
                onClick={handleReset}
              >
                Reset
              </Button>
            )}
          </div>
        </form>
      </Card>

      {verifiedData && (
        <Card className="space-y-5">
          {dispensedDone ? (
            <div className="space-y-4 rounded-2xl border border-[#d6ebdf] bg-[#f4fbf7] p-6 text-center dark:border-[#244333] dark:bg-[#192821]">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#2e6f4e] dark:text-[#8fd4ae]" />
              <h3 className="text-base font-bold text-momora-purple-text dark:text-[#ede7ef]">
                Prescription Dispensed Successfully
              </h3>
              <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                Dispensed at <strong>{pharmacyName}</strong> by <strong>{pharmacistName}</strong>.
              </p>
              <Button size="sm" variant="secondary" onClick={handleReset}>
                Verify another code
              </Button>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/60 p-4 dark:border-[#342a3d] dark:bg-[#241e2c]">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                      {verifiedData.doctor_name}
                    </p>
                    <p className="inline-flex items-center gap-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                      <Building2 className="h-3.5 w-3.5" />
                      {verifiedData.hospital_name}
                    </p>
                  </div>
                  <Badge tone="mint">Valid</Badge>
                </div>

                {verifiedData.expires_at && (
                  <p className="mt-2 text-xs text-momora-muted dark:text-[#b4a7be]">
                    Expires: {formatUtcTimestamp(verifiedData.expires_at)}
                  </p>
                )}

                {verifiedData.diagnosis_note && (
                  <p className="mt-3 text-xs text-momora-subtitle dark:text-[#c7bccd]">
                    <strong>Diagnosis:</strong> {sanitizeDisplayText(verifiedData.diagnosis_note)}
                  </p>
                )}
                {verifiedData.doctor_instructions && (
                  <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                    <strong>Instructions:</strong>{' '}
                    {sanitizeDisplayText(verifiedData.doctor_instructions)}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold tracking-wider text-momora-muted uppercase dark:text-[#9c8ea7]">
                  Medicines ({verifiedData.medicines?.length ?? 0})
                </p>
                <div className="divide-y divide-momora-border-subtle rounded-xl border border-momora-border-subtle dark:divide-[#2e2536] dark:border-[#342a3d]">
                  {(verifiedData.medicines ?? []).map((med, idx) => (
                    <div key={idx} className="space-y-1 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                          <Pill className="h-3.5 w-3.5 text-momora-purple" />
                          {med.medicine_name} {med.strength ? `(${med.strength})` : ''}
                        </span>
                        {med.quantity && <Badge tone="neutral">{med.quantity}</Badge>}
                      </div>
                      <p className="text-xs text-momora-subtitle dark:text-[#c7bccd]">
                        {med.dosage} · {med.frequency} · {med.duration}
                      </p>
                      {med.instructions && (
                        <p className="text-xs text-momora-muted dark:text-[#a69cad]">
                          {sanitizeDisplayText(med.instructions)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => void handleDispense(e)}
                className="space-y-4 border-t border-momora-border-subtle pt-4 dark:border-[#2e2536]"
                noValidate
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Pharmacy Name"
                    value={pharmacyName}
                    onChange={(e) => setPharmacyName(e.target.value)}
                    placeholder="e.g., Willow Pharmacy"
                    required
                  />
                  <Input
                    label="Pharmacist Name"
                    value={pharmacistName}
                    onChange={(e) => setPharmacistName(e.target.value)}
                    placeholder="e.g., Registered Pharmacist"
                    required
                  />
                </div>

                {dispenseError && <ErrorBanner message={dispenseError} />}

                <Button
                  type="submit"
                  fullWidth
                  isLoading={isDispensing}
                  leftIcon={isDispensing ? undefined : <CheckCircle2 className="h-4 w-4" />}
                >
                  Confirm &amp; Dispense
                </Button>
              </form>
            </>
          )}
        </Card>
      )}

      <p className="pt-1 text-center text-xs text-momora-muted dark:text-[#9c8ea7]">
        Demo mode — pharmacy authentication is not enabled yet.
      </p>
    </div>
  )
}
