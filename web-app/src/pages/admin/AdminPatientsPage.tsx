import { useCallback, useEffect, useMemo, useState } from 'react'
import { Power, RefreshCw, Search, Stethoscope, Users } from 'lucide-react'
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
  PageHeader,
  Tabs,
  type TableColumn,
} from '@/components'
import { useDebouncedValue, useToast } from '@/hooks'
import { adminService } from '@/services'
import type { PatientAccountItem } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

export function AdminPatientsPage() {
  const { showToast } = useToast()

  const [patients, setPatients] = useState<PatientAccountItem[]>([])
  const [statusTab, setStatusTab] = useState<'all' | 'active' | 'inactive'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebouncedValue(searchQuery, 200)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [toggleTarget, setToggleTarget] = useState<PatientAccountItem | null>(null)
  const [isToggling, setIsToggling] = useState(false)

  const refreshPatients = useCallback(async (background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await adminService.getPatients()
      if (response.success && Array.isArray(response.data)) {
        setPatients(response.data)
      } else {
        throw new Error(response.message || 'Unable to load patient directory.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch patient directory.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    adminService
      .getPatients()
      .then((response) => {
        if (!active) return
        if (response.success && Array.isArray(response.data)) {
          setPatients(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load patient directory.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch patient directory.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return
    setIsToggling(true)
    try {
      const res = await adminService.togglePatientAccess(toggleTarget.id)
      if (res.success) {
        const nextActive = !toggleTarget.isActive
        setToggleTarget(null)
        await refreshPatients(true)
        showToast({
          tone: nextActive ? 'success' : 'info',
          title: nextActive ? 'Patient account activated' : 'Patient account deactivated',
          description: `${toggleTarget.name}'s access status has been updated.`,
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Action failed',
          description: res.message || 'Could not update patient access.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Action failed',
        description: getErrorMessage(error, 'Unable to toggle patient access.'),
      })
    } finally {
      setIsToggling(false)
    }
  }

  const filteredPatients = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    return patients.filter((p) => {
      if (statusTab === 'active' && !p.isActive) return false
      if (statusTab === 'inactive' && p.isActive) return false
      if (!q) return true
      const haystack = [p.name, p.patientIdText, p.assignedDoctorText, p.emailText]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [patients, statusTab, debouncedSearch])

  const columns: TableColumn<PatientAccountItem>[] = [
    {
      key: 'name',
      header: 'Patient',
      render: (row) => (
        <div>
          <p className="font-semibold text-momora-purple-text dark:text-[#ede7ef]">{row.name}</p>
          <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
            {row.patientIdText} {row.emailText ? `· ${row.emailText}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'assignedDoctorText',
      header: 'Care Team',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-momora-subtitle dark:text-[#c7bccd]">
          <Stethoscope className="h-3.5 w-3.5 text-momora-purple" />
          {sanitizeDisplayText(row.assignedDoctorText, 'Unassigned')}
        </span>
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
      header: 'Access Control',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end">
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
        title="Manage Patients"
        subtitle="Search registered maternity patients, inspect assigned clinicians, and control portal access."
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
            onClick={() => void refreshPatients(true)}
            disabled={isRefreshing}
          >
            Refresh
          </Button>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshPatients(true)} />
      )}

      <Card className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            tabs={[
              { id: 'all', label: 'All Patients', count: patients.length },
              { id: 'active', label: 'Active', count: patients.filter((p) => p.isActive).length },
              {
                id: 'inactive',
                label: 'Inactive',
                count: patients.filter((p) => !p.isActive).length,
              },
            ]}
            activeId={statusTab}
            onChange={(id) => setStatusTab(id as typeof statusTab)}
          />

          <div className="w-full sm:w-72">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search patient name, code, doctor..."
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredPatients}
          getRowKey={(row) => row.id}
          emptyState={
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No matching patients"
              description="Adjust your search filter or status tab to see patient accounts."
            />
          }
        />
      </Card>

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
            ? 'This patient account will be blocked from signing in until reactivated.'
            : 'This restores login and portal access for this patient.'
        }
        confirmLabel={toggleTarget?.isActive ? 'Deactivate Access' : 'Restore Access'}
        isLoading={isToggling}
      />
    </div>
  )
}
