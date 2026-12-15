import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Building2,
  Edit3,
  Power,
  RefreshCw,
  Search,
  Stethoscope,
  UserPlus,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DashboardSkeleton,
  DataTable,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
  type TableColumn,
} from '@/components'
import { useDebouncedValue, useToast } from '@/hooks'
import { adminService } from '@/services'
import type { DoctorAccountItem } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

export function AdminDoctorsPage() {
  const { showToast } = useToast()

  const [doctors, setDoctors] = useState<DoctorAccountItem[]>([])
  const [clinicOptions, setClinicOptions] = useState<string[]>([
    'Willow Maternity Clinic',
    "SIMATS Women's Care",
    'City Central Maternity Center',
  ])
  const [statusTab, setStatusTab] = useState<'all' | 'active' | 'inactive'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebouncedValue(searchQuery, 200)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [editTarget, setEditTarget] = useState<DoctorAccountItem | null>(null)
  const [editName, setEditName] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editSpecialty, setEditSpecialty] = useState('')
  const [editLicenseId, setEditLicenseId] = useState('')
  const [editClinic, setEditClinic] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)

  const [toggleTarget, setToggleTarget] = useState<DoctorAccountItem | null>(null)
  const [isToggling, setIsToggling] = useState(false)

  const refreshDoctors = useCallback(async (background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await adminService.getDoctors()
      if (response.success && Array.isArray(response.data)) {
        setDoctors(response.data)
      } else {
        throw new Error(response.message || 'Unable to load doctor accounts.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch doctor directory.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.allSettled([adminService.getDoctors(), adminService.getAddDoctorFormData()])
      .then(([listRes, formRes]) => {
        if (!active) return
        if (listRes.status === 'fulfilled' && listRes.value.success && Array.isArray(listRes.value.data)) {
          setDoctors(listRes.value.data)
          setErrorMessage(null)
        } else {
          setErrorMessage('Failed to fetch doctor directory.')
        }
        if (formRes.status === 'fulfilled' && formRes.value.success && formRes.value.data?.availableClinics?.length) {
          setClinicOptions(formRes.value.data.availableClinics)
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const openEditModal = (doc: DoctorAccountItem) => {
    setEditTarget(doc)
    setEditName(doc.name || '')
    setEditEmail(doc.email || '')
    setEditSpecialty(doc.specialty || 'Obstetrics & Gynecology')
    setEditLicenseId(doc.licenseId || '')
    setEditClinic(doc.clinic || clinicOptions[0] || '')
    setEditError(null)
  }

  const handleSaveEdit = async (event: FormEvent) => {
    event.preventDefault()
    if (!editTarget) return
    if (!editName.trim() || !editEmail.trim() || !editSpecialty.trim()) {
      setEditError('Name, email, and specialty are required.')
      return
    }

    setEditError(null)
    setIsUpdating(true)
    try {
      const res = await adminService.updateDoctor({
        doctorId: editTarget.id,
        name: editName.trim(),
        email: editEmail.trim(),
        specialty: editSpecialty.trim(),
        licenseId: editLicenseId.trim(),
        clinic: editClinic.trim(),
      })
      if (res.success) {
        setEditTarget(null)
        await refreshDoctors(true)
        showToast({
          tone: 'success',
          title: 'Doctor updated',
          description: `${editName.trim()} details saved.`,
        })
      } else {
        setEditError(res.message || 'Could not update doctor account.')
      }
    } catch (error) {
      setEditError(getErrorMessage(error, 'Failed to update doctor account.'))
    } finally {
      setIsUpdating(false)
    }
  }

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return
    setIsToggling(true)
    try {
      const res = await adminService.toggleDoctorStatus(toggleTarget.id)
      if (res.success) {
        const nextActive = !toggleTarget.isActive
        setToggleTarget(null)
        await refreshDoctors(true)
        showToast({
          tone: nextActive ? 'success' : 'info',
          title: nextActive ? 'Doctor activated' : 'Doctor deactivated',
          description: `${toggleTarget.name}'s account status was updated.`,
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Status update failed',
          description: res.message || 'Unable to toggle doctor status.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Status update failed',
        description: getErrorMessage(error, 'Unable to update doctor status.'),
      })
    } finally {
      setIsToggling(false)
    }
  }

  const filteredDoctors = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    return doctors.filter((doc) => {
      if (statusTab === 'active' && !doc.isActive) return false
      if (statusTab === 'inactive' && doc.isActive) return false
      if (!q) return true
      const haystack = [
        doc.name,
        doc.email,
        doc.specialty,
        doc.licenseId,
        doc.clinic,
        doc.specialtyAndPatientsText,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [doctors, statusTab, debouncedSearch])

  const columns: TableColumn<DoctorAccountItem>[] = [
    {
      key: 'name',
      header: 'Clinician',
      render: (row) => (
        <div>
          <p className="font-semibold text-momora-purple-text dark:text-[#ede7ef]">{row.name}</p>
          <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
            {row.licenseId || 'No license ID'} {row.email ? `· ${row.email}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'specialty',
      header: 'Specialty & Caseload',
      render: (row) => (
        <div>
          <p className="text-xs font-semibold text-momora-purple-text dark:text-[#ede7ef]">
            {sanitizeDisplayText(row.specialtyAndPatientsText, row.specialty || '--')}
          </p>
          {row.clinic && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-momora-muted dark:text-[#9c8ea7]">
              <Building2 className="h-3 w-3" />
              {row.clinic}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.isActive ? 'mint' : 'danger'}>
          {row.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Edit3 className="h-3.5 w-3.5" />}
            onClick={() => openEditModal(row)}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant={row.isActive ? 'outline' : 'primary'}
            leftIcon={<Power className="h-3.5 w-3.5" />}
            onClick={() => setToggleTarget(row)}
          >
            {row.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ]

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Directory"
        title="Manage Doctors"
        subtitle="Inspect clinician accounts, update clinic credentials, or toggle account access."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
              onClick={() => void refreshDoctors(true)}
              disabled={isRefreshing}
            >
              Refresh
            </Button>
            <Link to="/admin/doctors/new">
              <Button size="sm" leftIcon={<UserPlus className="h-4 w-4" />}>
                Add Doctor
              </Button>
            </Link>
          </>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshDoctors(true)} />
      )}

      <Card className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            tabs={[
              { id: 'all', label: 'All Doctors', count: doctors.length },
              { id: 'active', label: 'Active', count: doctors.filter((d) => d.isActive).length },
              {
                id: 'inactive',
                label: 'Inactive',
                count: doctors.filter((d) => !d.isActive).length,
              },
            ]}
            activeId={statusTab}
            onChange={(id) => setStatusTab(id as typeof statusTab)}
          />

          <div className="w-full sm:w-72">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, license, clinic..."
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredDoctors}
          getRowKey={(row) => row.id}
          emptyState={
            <EmptyState
              icon={<Stethoscope className="h-5 w-5" />}
              title="No doctors match your filter"
              description="Try adjusting your search or add a new clinician account."
              action={
                <Link to="/admin/doctors/new">
                  <Button size="sm" leftIcon={<UserPlus className="h-4 w-4" />}>
                    Add Doctor
                  </Button>
                </Link>
              }
            />
          }
        />
      </Card>

      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Doctor Account"
        subtitle={editTarget ? `Updating ${editTarget.name}` : undefined}
      >
        <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              required
            />
            <Input
              label="Specialty"
              value={editSpecialty}
              onChange={(e) => setEditSpecialty(e.target.value)}
              required
            />
            <Input
              label="Medical License ID"
              value={editLicenseId}
              onChange={(e) => setEditLicenseId(e.target.value)}
            />
          </div>

          <Select
            label="Assigned Clinic"
            value={editClinic}
            onChange={(e) => setEditClinic(e.target.value)}
            options={Array.from(new Set([...clinicOptions, ...(editClinic ? [editClinic] : [])])).map(
              (c) => ({ label: c, value: c }),
            )}
          />

          {editError && <ErrorBanner message={editError} />}

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isUpdating}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => void handleConfirmToggle()}
        title={
          toggleTarget?.isActive
            ? `Deactivate ${toggleTarget.name}?`
            : `Activate ${toggleTarget?.name}?`
        }
        description={
          toggleTarget?.isActive
            ? 'This clinician will immediately lose login and dashboard access until reactivated.'
            : 'This restores login and clinical portal access for this doctor.'
        }
        confirmLabel={toggleTarget?.isActive ? 'Deactivate Account' : 'Activate Account'}
        isLoading={isToggling}
      />
    </div>
  )
}
