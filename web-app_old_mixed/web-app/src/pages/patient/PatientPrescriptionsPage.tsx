import { useCallback, useEffect, useMemo, useState } from 'react'
import { Building2, CheckCircle2, FileText, Pill, Printer, RefreshCw, Search, ShieldCheck } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  PageHeader,
  Tabs,
  type BadgeTone,
} from '@/components'
import { useDebouncedValue } from '@/hooks'
import { eprescriptionService } from '@/services'
import type { PatientPrescriptionItem } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

function getStatusTone(status: string): BadgeTone {
  switch (status.toLowerCase()) {
    case 'dispensed':
      return 'mint'
    case 'expired':
      return 'amber'
    case 'cancelled':
      return 'danger'
    case 'issued':
    default:
      return 'purple'
  }
}

export function PatientPrescriptionsPage() {
  const [items, setItems] = useState<PatientPrescriptionItem[]>([])
  const [statusTab, setStatusTab] = useState<'all' | 'issued' | 'dispensed' | 'expired'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebouncedValue(searchQuery, 200)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [selectedRx, setSelectedRx] = useState<PatientPrescriptionItem | null>(null)

  const refreshPrescriptions = useCallback(async (background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await eprescriptionService.getPatientPrescriptions()
      if (response.success && Array.isArray(response.data)) {
        setItems(response.data)
      } else {
        throw new Error(response.message || 'Unable to load prescriptions.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch e-prescriptions.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    eprescriptionService
      .getPatientPrescriptions()
      .then((response) => {
        if (!active) return
        if (response.success && Array.isArray(response.data)) {
          setItems(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load prescriptions.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch e-prescriptions.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filteredItems = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    return items.filter((rx) => {
      if (statusTab !== 'all' && rx.status.toLowerCase() !== statusTab) return false
      if (!q) return true
      const medText = rx.medicines.map((m) => `${m.medicine_name} ${m.dosage}`).join(' ')
      const haystack = [rx.doctor_name, rx.hospital_name, rx.diagnosis_note, medText]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [items, statusTab, debouncedSearch])

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Digital Pharmacy"
        title="My E-Prescriptions"
        subtitle="View digital prescriptions issued by your maternity clinician and track pharmacy dispensing status."
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
            onClick={() => void refreshPrescriptions(true)}
            disabled={isRefreshing}
          >
            Refresh
          </Button>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshPrescriptions(true)} />
      )}

      <Card className="space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            tabs={[
              { id: 'all', label: 'All', count: items.length },
              {
                id: 'issued',
                label: 'Active / Issued',
                count: items.filter((r) => r.status.toLowerCase() === 'issued').length,
              },
              {
                id: 'dispensed',
                label: 'Dispensed',
                count: items.filter((r) => r.status.toLowerCase() === 'dispensed').length,
              },
              {
                id: 'expired',
                label: 'Expired',
                count: items.filter((r) => r.status.toLowerCase() === 'expired').length,
              },
            ]}
            activeId={statusTab}
            onChange={(id) => setStatusTab(id as typeof statusTab)}
          />

          <div className="w-full sm:w-72">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doctor or medicine..."
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <EmptyState
            icon={<Pill className="h-5 w-5" />}
            title="No e-prescriptions found"
            description="Digital prescriptions issued during consultations will appear here."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredItems.map((rx) => (
              <div
                key={rx.prescription_id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-momora-border-subtle bg-white p-5 dark:border-[#342a3d] dark:bg-[#221c29]"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-momora-muted dark:text-[#9c8ea7]">
                        Rx #{rx.prescription_id}
                      </p>
                      <h3 className="text-base font-bold text-momora-purple-text dark:text-[#ede7ef]">
                        {rx.doctor_name}
                      </h3>
                      <p className="inline-flex items-center gap-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                        <Building2 className="h-3.5 w-3.5" />
                        {rx.hospital_name}
                      </p>
                    </div>
                    <Badge tone={getStatusTone(rx.status)}>{rx.status.toUpperCase()}</Badge>
                  </div>

                  {rx.diagnosis_note && (
                    <p className="text-xs text-momora-subtitle dark:text-[#c7bccd]">
                      <strong className="font-semibold">Diagnosis:</strong>{' '}
                      {sanitizeDisplayText(rx.diagnosis_note)}
                    </p>
                  )}

                  <div className="space-y-1.5 rounded-xl bg-momora-surface-subtle/60 p-3 dark:bg-[#1a1620]">
                    <p className="text-[11px] font-bold text-momora-muted uppercase dark:text-[#9c8ea7]">
                      Medicines ({rx.medicines.length})
                    </p>
                    {rx.medicines.slice(0, 3).map((med, idx) => (
                      <p
                        key={med.item_id ?? `${rx.prescription_id}-${idx}`}
                        className="text-xs text-momora-purple-text dark:text-[#ede7ef]"
                      >
                        • <strong>{med.medicine_name}</strong>{' '}
                        {med.strength ? `(${med.strength})` : ''} — {med.dosage}, {med.frequency}
                      </p>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-momora-border-subtle pt-3 text-xs dark:border-[#2e2536]">
                  <span className="text-momora-muted dark:text-[#9c8ea7]">
                    {rx.created_at ? new Date(rx.created_at).toLocaleDateString() : 'Issued'}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<FileText className="h-3.5 w-3.5" />}
                    onClick={() => setSelectedRx(rx)}
                  >
                    View Details
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(selectedRx)}
        onClose={() => setSelectedRx(null)}
        title={selectedRx ? `E-Prescription #${selectedRx.prescription_id}` : 'Prescription'}
        subtitle={
          selectedRx ? `${selectedRx.doctor_name} · ${selectedRx.hospital_name}` : undefined
        }
        size="lg"
      >
        {selectedRx && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/50 p-3.5 dark:border-[#342a3d] dark:bg-[#241e2c]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-momora-purple dark:text-[#d4b3dc]" />
                <span className="text-xs font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                  Status: {selectedRx.status.toUpperCase()}
                </span>
              </div>
              {selectedRx.expires_at && (
                <span className="text-xs text-momora-muted dark:text-[#b4a7be]">
                  Valid until: {new Date(selectedRx.expires_at).toLocaleDateString()}
                </span>
              )}
            </div>

            {selectedRx.diagnosis_note && (
              <div>
                <p className="text-xs font-bold text-momora-muted uppercase dark:text-[#9c8ea7]">
                  Diagnosis Note
                </p>
                <p className="mt-1 text-sm text-momora-purple-text dark:text-[#ede7ef]">
                  {sanitizeDisplayText(selectedRx.diagnosis_note)}
                </p>
              </div>
            )}

            {selectedRx.doctor_instructions && (
              <div>
                <p className="text-xs font-bold text-momora-muted uppercase dark:text-[#9c8ea7]">
                  Clinician Instructions
                </p>
                <p className="mt-1 text-sm text-momora-purple-text dark:text-[#ede7ef]">
                  {sanitizeDisplayText(selectedRx.doctor_instructions)}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-bold text-momora-muted uppercase dark:text-[#9c8ea7]">
                Prescribed Medicines
              </p>
              <div className="divide-y divide-momora-border-subtle rounded-xl border border-momora-border-subtle dark:divide-[#2e2536] dark:border-[#342a3d]">
                {selectedRx.medicines.map((med, idx) => (
                  <div key={med.item_id ?? idx} className="space-y-1 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                        {med.medicine_name} {med.strength ? `· ${med.strength}` : ''}
                      </p>
                      {med.quantity && <Badge tone="neutral">Qty: {med.quantity}</Badge>}
                    </div>
                    <p className="text-xs text-momora-subtitle dark:text-[#c7bccd]">
                      {med.dosage} · {med.frequency} · {med.duration}
                    </p>
                    {med.instructions && (
                      <p className="text-xs text-momora-muted dark:text-[#a69cad]">
                        Note: {sanitizeDisplayText(med.instructions)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {selectedRx.pharmacy_name && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#d6ebdf] bg-[#f4fbf7] p-3.5 text-xs text-[#24573e] dark:border-[#244333] dark:bg-[#192821] dark:text-[#8fd4ae]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Dispensed at <strong>{selectedRx.pharmacy_name}</strong>
                  {selectedRx.pharmacist_name ? ` by ${selectedRx.pharmacist_name}` : ''}
                  {selectedRx.dispensed_at
                    ? ` on ${new Date(selectedRx.dispensed_at).toLocaleString()}`
                    : ''}
                </span>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Printer className="h-4 w-4" />}
                onClick={() => window.print()}
              >
                Print Summary
              </Button>
              <Button size="sm" onClick={() => setSelectedRx(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
