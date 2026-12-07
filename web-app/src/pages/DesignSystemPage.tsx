import { useState } from 'react'
import {
  Activity,
  Baby,
  Bell,
  Calendar,
  HeartPulse,
  MessageSquareHeart,
  Pill,
  Search,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DashboardSkeleton,
  DataTable,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Tabs,
  Textarea,
  type TableColumn,
} from '@/components'
import { useToast } from '@/hooks'

interface SamplePatientRow {
  id: string
  code: string
  name: string
  gestationalAge: string
  latestBp: string
  status: 'Active' | 'Review' | 'Scheduled'
}

const SAMPLE_PATIENTS: SamplePatientRow[] = [
  {
    id: '5',
    code: 'P-13042',
    name: 'Maya Patel',
    gestationalAge: '24w 3d',
    latestBp: '112 / 72 mmHg',
    status: 'Active',
  },
  {
    id: '301',
    code: 'P-1030',
    name: 'Laila Ahmed',
    gestationalAge: '29w 1d',
    latestBp: '118 / 76 mmHg',
    status: 'Review',
  },
  {
    id: '302',
    code: 'P-1093',
    name: 'Emma Wilson',
    gestationalAge: '18w 5d',
    latestBp: '108 / 68 mmHg',
    status: 'Scheduled',
  },
]

export function DesignSystemPage() {
  const { showToast } = useToast()

  const [activeTab, setActiveTab] = useState('components')
  const [searchQuery, setSearchQuery] = useState('')
  const [trimester, setTrimester] = useState('2')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [showSkeleton, setShowSkeleton] = useState(false)

  const filteredPatients = SAMPLE_PATIENTS.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const columns: TableColumn<SamplePatientRow>[] = [
    {
      key: 'patient',
      header: 'Patient',
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.name} size="sm" tone="rose" />
          <div>
            <p className="font-semibold text-momora-purple-text dark:text-[#ede7ef]">{row.name}</p>
            <p className="text-xs text-momora-muted dark:text-[#a69cad]">{row.code}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'gestationalAge',
      header: 'Gestational Age',
      render: (row) => <span className="font-medium">{row.gestationalAge}</span>,
    },
    {
      key: 'latestBp',
      header: 'Latest BP',
      render: (row) => <span>{row.latestBp}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const tone =
          row.status === 'Active' ? 'mint' : row.status === 'Review' ? 'amber' : 'purple'
        return (
          <Badge tone={tone} dot>
            {row.status}
          </Badge>
        )
      },
    },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Momora AI · Web Design System"
        title="Clinical Component Library & Layout System"
        subtitle="Adapted from the Momora AI Android palette, Inter typography, and role architecture for desktop, tablet, and mobile browsers."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSkeleton((prev) => !prev)}
            >
              {showSkeleton ? 'Show Components' : 'Preview Skeletons'}
            </Button>
            <Button size="sm" onClick={() => setIsModalOpen(true)}>
              Open Dialog
            </Button>
          </>
        }
      />

      {/* Quick Auth Entry Banner */}
      <Card variant="lavender" padding="md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-momora-purple dark:text-[#d4b3dc]">
              Authenticated Portals
            </p>
            <p className="mt-1 text-sm text-momora-subtitle dark:text-[#c7bccd]">
              Sign in with real Patient, Doctor, or Administrator credentials to access role portals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/role-select">
              <Button size="sm" variant="primary">
                Go to Role Login
              </Button>
            </Link>
            <Link to="/signup">
              <Button size="sm" variant="outline">
                Patient Sign Up
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {showSkeleton ? (
        <DashboardSkeleton />
      ) : (
        <>
          <Tabs
            activeId={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'components', label: 'Primitives & Cards' },
              { id: 'tables', label: 'Data Tables & Forms', count: filteredPatients.length },
              { id: 'feedback', label: 'Toasts & Dialogs' },
            ]}
          />

          {activeTab === 'components' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Gestational Age"
                  value="24w 3d"
                  meta="Second Trimester · Due 13 Feb 2027"
                  icon={<Baby className="h-4 w-4" />}
                  tone="rose"
                />
                <StatCard
                  label="Blood Pressure"
                  value="112 / 72"
                  meta="mmHg · Pulse 78 bpm"
                  icon={<HeartPulse className="h-4 w-4" />}
                  tone="purple"
                />
                <StatCard
                  label="Daily Adherence"
                  value="2 of 2"
                  meta="All medications taken today"
                  icon={<Pill className="h-4 w-4" />}
                  tone="mint"
                />
                <StatCard
                  label="Assigned Caseload"
                  value="18"
                  meta="6 clinic visits today"
                  icon={<Stethoscope className="h-4 w-4" />}
                  tone="blue"
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader
                    title="Buttons & Badges"
                    subtitle="Consistent Momora Plum & semantic clinical states"
                  />
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <Button variant="primary">Primary Action</Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="outline">Outline</Button>
                    <Button variant="ghost">Ghost</Button>
                    <Button variant="danger">Danger</Button>
                    <Button variant="primary" isLoading>
                      Saving
                    </Button>
                  </div>
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <Badge tone="purple" dot>
                      Second Trimester
                    </Badge>
                    <Badge tone="mint" dot>
                      Confirmed
                    </Badge>
                    <Badge tone="rose">Patient</Badge>
                    <Badge tone="blue">Doctor</Badge>
                    <Badge tone="amber">Pending Review</Badge>
                    <Badge tone="danger">Urgent</Badge>
                  </div>
                </Card>

                <Card>
                  <CardHeader
                    title="Surface Variants & Avatars"
                    subtitle="Subtle 1px borders and role-tinted surfaces"
                  />
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <Card variant="blush" padding="sm">
                      <p className="text-xs font-bold text-[#c04b76]">Blush Card</p>
                      <p className="mt-0.5 text-[11px] text-momora-muted">Patient highlight</p>
                    </Card>
                    <Card variant="blue" padding="sm">
                      <p className="text-xs font-bold text-[#2563eb]">Clinical Blue</p>
                      <p className="mt-0.5 text-[11px] text-momora-muted">Doctor portal</p>
                    </Card>
                    <Card variant="amber" padding="sm">
                      <p className="text-xs font-bold text-[#b45309]">Warm Amber</p>
                      <p className="mt-0.5 text-[11px] text-momora-muted">Admin notice</p>
                    </Card>
                  </div>
                  <div className="mt-5 flex items-center gap-3">
                    <Avatar name="Maya Patel" size="sm" tone="rose" />
                    <Avatar name="Amelia Chen" size="md" tone="blue" />
                    <Avatar name="Alex Morgan" size="lg" tone="amber" />
                    <Avatar name="Momora AI" size="xl" tone="purple" />
                  </div>
                </Card>
              </div>
            </div>
          )}

          {activeTab === 'tables' && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2" padding="none">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-momora-border-subtle p-5 dark:border-[#2e2536]">
                    <div>
                      <h3 className="text-base font-bold text-momora-purple-text dark:text-[#ede7ef]">
                        Patient Roster Table
                      </h3>
                      <p className="text-xs text-momora-muted dark:text-[#b5acb9]">
                        Responsive horizontal scroll table for clinical caseloads
                      </p>
                    </div>
                    <div className="w-full sm:w-56">
                      <Input
                        placeholder="Search name or code..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        leftIcon={<Search className="h-4 w-4" />}
                      />
                    </div>
                  </div>
                  <DataTable
                    className="rounded-none border-0 shadow-none"
                    columns={columns}
                    data={filteredPatients}
                    getRowKey={(row) => row.id}
                    onRowClick={(row) =>
                      showToast({
                        tone: 'info',
                        title: row.name,
                        description: `${row.code} · ${row.gestationalAge}`,
                      })
                    }
                    emptyState={
                      <div className="p-6">
                        <EmptyState
                          icon={<Users className="h-5 w-5" />}
                          title="No matching patients"
                          description="Try clearing your search query."
                        />
                      </div>
                    }
                  />
                </Card>

                <Card>
                  <CardHeader
                    title="Form Controls"
                    subtitle="Accessible labels, hints & validation"
                  />
                  <div className="mt-4 space-y-4">
                    <Input
                      label="Systolic BP (mmHg)"
                      placeholder="e.g. 114"
                      leftIcon={<Activity className="h-4 w-4" />}
                    />
                    <Select
                      label="Trimester View"
                      value={trimester}
                      onChange={(e) => setTrimester(e.target.value)}
                      options={[
                        { label: 'First Trimester (Weeks 1–13)', value: '1' },
                        { label: 'Second Trimester (Weeks 14–27)', value: '2' },
                        { label: 'Third Trimester (Weeks 28–40)', value: '3' },
                      ]}
                    />
                    <Textarea
                      label="Clinical Advice Note"
                      placeholder="Write guidance for patient..."
                    />
                  </div>
                </Card>
              </div>
            </div>
          )}

          {activeTab === 'feedback' && (
            <div className="space-y-6">
              <ErrorBanner
                message="Sample API warning banner: Unable to sync latest blood pressure log."
                onRetry={() =>
                  showToast({ tone: 'success', title: 'Retry triggered', description: 'Sync refreshed.' })
                }
              />

              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader
                    title="Toast Notifications"
                    subtitle="Non-intrusive bottom-right status alerts"
                  />
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                      onClick={() =>
                        showToast({
                          tone: 'success',
                          title: 'Vitals saved',
                          description: 'Blood pressure reading logged to your health record.',
                        })
                      }
                    >
                      Success Toast
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Bell className="h-3.5 w-3.5" />}
                      onClick={() =>
                        showToast({
                          tone: 'info',
                          title: 'Appointment reminder',
                          description: 'Dr Amelia Chen · Tomorrow at 10:30.',
                        })
                      }
                    >
                      Info Toast
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Calendar className="h-3.5 w-3.5" />}
                      onClick={() =>
                        showToast({
                          tone: 'warning',
                          title: 'Code expiring soon',
                          description: 'E-prescription verification codes expire in 15 minutes.',
                        })
                      }
                    >
                      Warning Toast
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        showToast({
                          tone: 'error',
                          title: 'Upload failed',
                          description: 'File exceeds the 10 MB limit.',
                        })
                      }
                    >
                      Error Toast
                    </Button>
                  </div>
                </Card>

                <Card>
                  <CardHeader
                    title="Modals & Confirm Dialogs"
                    subtitle="Keyboard Escape support & clear action hierarchy"
                  />
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Button
                      size="sm"
                      leftIcon={<MessageSquareHeart className="h-4 w-4" />}
                      onClick={() => setIsModalOpen(true)}
                    >
                      Open Detail Modal
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => setIsConfirmOpen(true)}
                    >
                      Open Confirm Dialog
                    </Button>
                  </div>
                </Card>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Antenatal Visit Summary"
        subtitle="Willow Maternity Clinic · Room 3"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              Close
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setIsModalOpen(false)
                showToast({ tone: 'success', title: 'Confirmed' })
              }}
            >
              Confirm Visit
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-momora-subtitle dark:text-[#c7bccd]">
          Routine second-trimester antenatal check with Dr Amelia Chen. Bring your recent blood count
          and ultrasound reports.
        </p>
      </Modal>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => {
          setIsConfirmOpen(false)
          showToast({ tone: 'warning', title: 'Action confirmed' })
        }}
        title="Cancel appointment?"
        description="This will notify both the patient and the assigned doctor immediately."
        confirmLabel="Cancel Appointment"
      />
    </div>
  )
}
