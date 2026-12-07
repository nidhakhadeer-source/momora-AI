import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  FileWarning,
  MessageSquareHeart,
  Pill,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  DataTable,
  EmptyState,
  ErrorBanner,
  Input,
  PageHeader,
  Tabs,
  type TableColumn,
} from '@/components'
import { useDebouncedValue } from '@/hooks'
import { doctorService } from '@/services'
import type { AssignedPatientItem } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

export function AssignedPatientsPage() {
  const navigate = useNavigate()

  const [patients, setPatients] = useState<AssignedPatientItem[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [filterTab, setFilterTab] = useState<'all' | 'review'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebouncedValue(searchQuery, 200)

  const loadPage = useCallback(async (targetPage: number, background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await doctorService.getAssignedPatients(targetPage, 15)
      if (response.success && Array.isArray(response.data)) {
        setPatients(response.data)
        setPage(response.page ?? targetPage)
        setTotalPages(response.totalPages ?? 1)
        setTotalCount(response.total ?? response.data.length)
      } else {
        throw new Error(response.message || 'Unable to load assigned patients.')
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
    doctorService
      .getAssignedPatients(1, 15)
      .then((response) => {
        if (!active) return
        if (response.success && Array.isArray(response.data)) {
          setPatients(response.data)
          setPage(response.page ?? 1)
          setTotalPages(response.totalPages ?? 1)
          setTotalCount(response.total ?? response.data.length)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load assigned patients.')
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

  const filteredPatients = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    return patients.filter((p) => {
      if (filterTab === 'review' && !p.needsReview) return false
      if (!q) return true
      const haystack = [
        p.name,
        p.patientIdText,
        p.gestationalAge,
        p.dueDateText,
        p.latestVitalsNote,
        p.reviewType,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [patients, filterTab, debouncedSearch])

  const columns: TableColumn<AssignedPatientItem>[] = [
    {
      key: 'name',
      header: 'Patient',
      render: (row) => (
        <div>
          <p className="font-semibold text-momora-purple-text dark:text-[#ede7ef]">{row.name}</p>
          <p className="text-xs text-momora-muted dark:text-[#9c8ea7]">{row.patientIdText}</p>
        </div>
      ),
    },
    {
      key: 'gestationalAge',
      header: 'Pregnancy',
      render: (row) => (
        <div>
          <p className="font-medium text-momora-purple-text dark:text-[#ede7ef]">
            {sanitizeDisplayText(row.gestationalAge)}
          </p>
          {row.dueDateText && (
            <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
              {sanitizeDisplayText(row.dueDateText)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'latestVitalsNote',
      header: 'Latest Vitals & Visit',
      render: (row) => (
        <div className="max-w-xs">
          <p className="truncate text-xs font-medium text-momora-subtitle dark:text-[#c7bccd]">
            {sanitizeDisplayText(row.latestVitalsNote, 'No vitals logged')}
          </p>
          {row.visitNote && (
            <p className="truncate text-xs text-momora-muted dark:text-[#9c8ea7]">
              {sanitizeDisplayText(row.visitNote)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'needsReview',
      header: 'Review Status',
      render: (row) =>
        row.needsReview ? (
          <Badge tone="rose">
            <FileWarning className="mr-1 h-3.5 w-3.5" />
            {row.reviewType || 'Pending review'}
          </Badge>
        ) : (
          <Badge tone="mint">Up to date</Badge>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div
          className="flex flex-wrap justify-end gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <Link to={`/doctor/patients/${encodeURIComponent(row.id)}`}>
            <Button size="sm" variant="secondary">
              History
            </Button>
          </Link>
          <Link to={`/doctor/patients/${encodeURIComponent(row.id)}/monitoring`}>
            <Button size="sm" variant="outline" aria-label={`Monitoring for ${row.name}`}>
              <Activity className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Link to={`/doctor/consultations?patientId=${encodeURIComponent(row.id)}`}>
            <Button size="sm" variant="outline" aria-label={`Message ${row.name}`}>
              <MessageSquareHeart className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Link to={`/doctor/prescriptions/new?patientId=${encodeURIComponent(row.id)}`}>
            <Button size="sm" variant="outline" aria-label={`Prescribe for ${row.name}`}>
              <Pill className="h-3.5 w-3.5" />
            </Button>
          </Link>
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
        eyebrow="Clinical Care"
        title="Assigned Patients"
        subtitle={`Managing ${totalCount} assigned antenatal patients with history, vitals trends, and e-prescriptions.`}
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
            onClick={() => void loadPage(page, true)}
            disabled={isRefreshing}
          >
            Refresh
          </Button>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void loadPage(page, true)} />
      )}

      <Card className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            tabs={[
              { id: 'all', label: 'All Patients', count: patients.length },
              {
                id: 'review',
                label: 'Needs Review',
                count: patients.filter((p) => p.needsReview).length,
              },
            ]}
            activeId={filterTab}
            onChange={(id) => setFilterTab(id as 'all' | 'review')}
          />

          <div className="w-full sm:w-72">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search patient name, code, vitals..."
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredPatients}
          getRowKey={(row) => row.id}
          onRowClick={(row) => navigate(`/doctor/patients/${encodeURIComponent(row.id)}`)}
          emptyState={
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No matching patients"
              description="Adjust your search filter or check back once patients are assigned to your clinic."
            />
          }
        />

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-momora-border-subtle pt-4 dark:border-[#2e2536]">
            <span className="text-xs text-momora-muted dark:text-[#b4a7be]">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={page <= 1 || isRefreshing}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
                onClick={() => void loadPage(page - 1, true)}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={page >= totalPages || isRefreshing}
                rightIcon={<ChevronRight className="h-4 w-4" />}
                onClick={() => void loadPage(page + 1, true)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
