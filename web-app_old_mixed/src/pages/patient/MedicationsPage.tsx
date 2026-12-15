import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  History,
  Pill,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DashboardSkeleton,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
  Textarea,
} from '@/components'
import { useDebouncedValue, useToast } from '@/hooks'
import { patientService } from '@/services'
import type { MedicationItem, MedicationReminderData } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

interface MedicationFormState {
  name: string
  dosage: string
  frequency: string
  reminderTime: string
  instructions: string
  startDate: string
  endDate: string
  doctorName: string
}

function createEmptyMedForm(): MedicationFormState {
  return {
    name: '',
    dosage: '',
    frequency: 'Daily',
    reminderTime: '08:00',
    instructions: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: '',
    doctorName: '',
  }
}

export function MedicationsPage() {
  const { showToast } = useToast()

  const [data, setData] = useState<MedicationReminderData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active')
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebouncedValue(searchQuery, 200)
  const [markingId, setMarkingId] = useState<number | null>(null)

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MedicationItem | null>(null)
  const [formState, setFormState] = useState<MedicationFormState>(createEmptyMedForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [discontinueTarget, setDiscontinueTarget] = useState<MedicationItem | null>(null)
  const [isDiscontinuing, setIsDiscontinuing] = useState(false)

  const refreshData = useCallback(async (background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await patientService.getMedicationReminders()
      if (response.success && response.data) {
        setData(response.data)
      } else {
        throw new Error(response.message || 'Unable to load medications.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch medication reminders.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    patientService
      .getMedicationReminders()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setData(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load medications.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch medication reminders.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const openAddModal = () => {
    setEditingItem(null)
    setFormState(createEmptyMedForm())
    setFormError(null)
    setIsFormOpen(true)
  }

  const openEditModal = (item: MedicationItem) => {
    setEditingItem(item)
    setFormState({
      name: item.name || '',
      dosage: item.dosage || '',
      frequency: item.frequency || 'Daily',
      reminderTime: item.reminderTime || '08:00',
      instructions: item.instructions || '',
      startDate: item.startDate || new Date().toISOString().slice(0, 10),
      endDate: item.endDate || '',
      doctorName: item.doctorName || '',
    })
    setFormError(null)
    setIsFormOpen(true)
  }

  const handleMarkTaken = async (item: MedicationItem) => {
    setMarkingId(item.id)
    try {
      const response = await patientService.markMedicationTaken(item.id)
      if (response.success) {
        await refreshData(true)
        showToast({
          tone: 'success',
          title: 'Dose logged',
          description: `${sanitizeDisplayText(item.name)} marked as taken.`,
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Update failed',
          description: response.message || 'Could not log dose.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Update failed',
        description: getErrorMessage(error, 'Could not mark medication as taken.'),
      })
    } finally {
      setMarkingId(null)
    }
  }

  const handleSaveForm = async (event: FormEvent) => {
    event.preventDefault()
    if (!formState.name.trim() || !formState.dosage.trim() || !formState.reminderTime.trim()) {
      setFormError('Medication name, dosage, and reminder time are required.')
      return
    }
    setFormError(null)
    setIsSaving(true)

    try {
      const response = editingItem
        ? await patientService.editMedication({
            medicationId: editingItem.id,
            name: formState.name.trim(),
            dosage: formState.dosage.trim(),
            frequency: formState.frequency,
            reminderTime: formState.reminderTime,
            instructions: formState.instructions.trim() || undefined,
            startDate: formState.startDate || undefined,
            endDate: formState.endDate || undefined,
            doctorName: formState.doctorName.trim() || undefined,
          })
        : await patientService.addMedication({
            name: formState.name.trim(),
            dosage: formState.dosage.trim(),
            frequency: formState.frequency,
            reminderTime: formState.reminderTime,
            instructions: formState.instructions.trim() || undefined,
            startDate: formState.startDate || undefined,
            endDate: formState.endDate || undefined,
            doctorName: formState.doctorName.trim() || undefined,
          })

      if (response.success) {
        setIsFormOpen(false)
        await refreshData(true)
        showToast({
          tone: 'success',
          title: editingItem ? 'Medication updated' : 'Medication added',
          description: `${formState.name.trim()} saved to your daily schedule.`,
        })
      } else {
        setFormError(response.message || 'Could not save medication.')
      }
    } catch (error) {
      setFormError(getErrorMessage(error, 'Failed to save medication.'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleConfirmDiscontinue = async () => {
    if (!discontinueTarget) return
    setIsDiscontinuing(true)
    try {
      const response = await patientService.discontinueMedication(discontinueTarget.id)
      if (response.success) {
        setDiscontinueTarget(null)
        await refreshData(true)
        showToast({
          tone: 'info',
          title: 'Medication discontinued',
          description: `${sanitizeDisplayText(discontinueTarget.name)} removed from active reminders.`,
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Action failed',
          description: response.message || 'Unable to discontinue medication.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Action failed',
        description: getErrorMessage(error, 'Unable to discontinue medication.'),
      })
    } finally {
      setIsDiscontinuing(false)
    }
  }

  const filteredMedications = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    const list = data?.medications ?? []
    if (!q) return list
    return list.filter((m) =>
      [m.name, m.dosageAndTime, m.doctorName, m.instructions]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }, [data?.medications, debouncedSearch])

  const filteredHistory = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    const list = data?.history ?? []
    if (!q) return list
    return list.filter((h) =>
      [h.medicationName, h.action, h.notes, h.formattedDate]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }, [data?.history, debouncedSearch])

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const takenCount = data?.takenCount ?? 0
  const totalCount = data?.totalCount ?? 0
  const percent = totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={sanitizeDisplayText(data?.dateText, 'Daily Care')}
        title="Medication Reminders"
        subtitle="Manage daily prenatal vitamins and prescribed medicines, track adherence, and review logs."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
              onClick={() => void refreshData(true)}
              disabled={isRefreshing}
            >
              Refresh
            </Button>
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openAddModal}>
              Add Medication
            </Button>
          </>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshData(true)} />
      )}

      {/* Adherence Banner */}
      <Card className="border-[#eadce8] bg-gradient-to-br from-[#fdf8fb] via-white to-[#f4fbf7] dark:border-[#3b2f45] dark:from-[#231b29] dark:via-[#1e1a24] dark:to-[#1b2822]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-momora-muted uppercase dark:text-[#9c8ea7]">
              Today&apos;s Adherence
            </p>
            <h2 className="mt-1 text-2xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
              {takenCount} of {totalCount} doses taken ({percent}%)
            </h2>
            {data?.progressStatusText && (
              <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                {sanitizeDisplayText(data.progressStatusText)}
              </p>
            )}
          </div>
          <div className="w-full sm:w-56">
            <div className="h-3 overflow-hidden rounded-full bg-[#e9dfef] dark:bg-[#33293c]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2e6f4e] to-[#6e4f76] transition-all duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        </div>
      </Card>

      <Card className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            tabs={[
              { id: 'active', label: 'Active Schedule', count: data?.medications.length ?? 0 },
              { id: 'history', label: 'Adherence History', count: data?.history.length ?? 0 },
            ]}
            activeId={activeTab}
            onChange={(id) => setActiveTab(id as 'active' | 'history')}
          />

          <div className="w-full sm:w-72">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search medications or notes..."
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
        </div>

        {activeTab === 'active' ? (
          filteredMedications.length === 0 ? (
            <EmptyState
              icon={<Pill className="h-5 w-5" />}
              title="No active medications"
              description="Add prenatal vitamins or prescribed medications to track daily reminders."
              action={
                <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openAddModal}>
                  Add Medication
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredMedications.map((med) => (
                <div
                  key={med.id}
                  className={cn(
                    'flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center',
                    med.isTaken
                      ? 'border-[#d6ebdf] bg-[#f4fbf7] dark:border-[#244333] dark:bg-[#192821]'
                      : 'border-momora-border-subtle bg-white dark:border-[#342a3d] dark:bg-[#221c29]',
                  )}
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div
                      className={cn(
                        'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        med.isTaken
                          ? 'bg-[#e3f5eb] text-[#2e6f4e] dark:bg-[#214232] dark:text-[#8fd4ae]'
                          : 'bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]',
                      )}
                    >
                      <Pill className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                          {sanitizeDisplayText(med.name)}
                        </h3>
                        {med.isTaken ? (
                          <Badge tone="mint">
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                            {med.takenTimeNote || 'Taken'}
                          </Badge>
                        ) : (
                          <Badge tone="amber">
                            <Clock className="mr-1 h-3.5 w-3.5" />
                            {med.dueLaterText || med.reminderTime || 'Due'}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs font-medium text-momora-subtitle dark:text-[#c7bccd]">
                        {sanitizeDisplayText(med.dosageAndTime)}
                      </p>
                      {med.doctorPrescriptionNote && (
                        <p className="text-xs text-momora-muted dark:text-[#a69cad]">
                          {sanitizeDisplayText(med.doctorPrescriptionNote)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    {!med.isTaken && (
                      <Button
                        size="sm"
                        isLoading={markingId === med.id}
                        leftIcon={<Circle className="h-3.5 w-3.5" />}
                        onClick={() => void handleMarkTaken(med)}
                      >
                        Mark Taken
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                      onClick={() => openEditModal(med)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Discontinue ${med.name}`}
                      onClick={() => setDiscontinueTarget(med)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#b71c1c] dark:text-[#f87171]" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : filteredHistory.length === 0 ? (
          <EmptyState
            icon={<History className="h-5 w-5" />}
            title="No adherence logs yet"
            description="Completed doses and medication changes will appear here."
          />
        ) : (
          <div className="divide-y divide-momora-border-subtle dark:divide-[#2e2536]">
            {filteredHistory.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
              >
                <div>
                  <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                    {sanitizeDisplayText(item.medicationName)}
                  </p>
                  <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                    {sanitizeDisplayText(item.notes || item.dosageAndTime || item.action)}
                  </p>
                </div>
                <div className="text-right">
                  <Badge tone="mint">{item.action}</Badge>
                  <p className="mt-1 text-[11px] text-momora-muted dark:text-[#9c8ea7]">
                    {item.formattedDate} · {item.formattedTime}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Add / Edit Medication Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingItem ? 'Edit Medication' : 'Add Medication'}
        subtitle="Configure dosage, reminder schedule, and prescriber instructions"
      >
        <form onSubmit={(e) => void handleSaveForm(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Medication Name"
              value={formState.name}
              onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Prenatal Vitamin"
              required
            />
            <Input
              label="Dosage"
              value={formState.dosage}
              onChange={(e) => setFormState((prev) => ({ ...prev, dosage: e.target.value }))}
              placeholder="e.g., 1 tablet, 400 mcg"
              required
            />
            <Select
              label="Frequency"
              value={formState.frequency}
              onChange={(e) => setFormState((prev) => ({ ...prev, frequency: e.target.value }))}
              options={[
                { label: 'Daily', value: 'Daily' },
                { label: 'Once daily', value: 'Once daily' },
                { label: 'Twice daily', value: 'Twice daily' },
                { label: 'Weekly', value: 'Weekly' },
                { label: 'As needed', value: 'As needed' },
              ]}
            />
            <Input
              label="Reminder Time"
              type="time"
              value={formState.reminderTime}
              onChange={(e) => setFormState((prev) => ({ ...prev, reminderTime: e.target.value }))}
              required
            />
            <Input
              label="Start Date"
              type="date"
              value={formState.startDate}
              onChange={(e) => setFormState((prev) => ({ ...prev, startDate: e.target.value }))}
            />
            <Input
              label="End Date (Optional)"
              type="date"
              value={formState.endDate}
              onChange={(e) => setFormState((prev) => ({ ...prev, endDate: e.target.value }))}
            />
          </div>

          <Input
            label="Prescribing Doctor (Optional)"
            value={formState.doctorName}
            onChange={(e) => setFormState((prev) => ({ ...prev, doctorName: e.target.value }))}
            placeholder="Dr Amelia Chen"
          />

          <Textarea
            label="Instructions (Optional)"
            value={formState.instructions}
            onChange={(e) => setFormState((prev) => ({ ...prev, instructions: e.target.value }))}
            placeholder="e.g., Take after breakfast with water"
            rows={2}
          />

          {formError && <ErrorBanner message={formError} />}

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              {editingItem ? 'Save Changes' : 'Add Medication'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(discontinueTarget)}
        onClose={() => setDiscontinueTarget(null)}
        onConfirm={() => void handleConfirmDiscontinue()}
        title={`Discontinue ${sanitizeDisplayText(discontinueTarget?.name, 'medication')}?`}
        description="This removes the medication from your active daily checklist while preserving past adherence logs."
        confirmLabel="Discontinue"
        isLoading={isDiscontinuing}
      />
    </div>
  )
}
