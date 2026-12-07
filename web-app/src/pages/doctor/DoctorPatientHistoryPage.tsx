import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileText,
  MessageSquareHeart,
  Pill,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  EmptyState,
  ErrorBanner,
  Modal,
  PageHeader,
  Tabs,
} from '@/components'
import { useToast } from '@/hooks'
import { doctorService, patientService } from '@/services'
import type { DoctorPatientSummaryData, MedicalReportItem, PatientMedicalHistoryData } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

export function DoctorPatientHistoryPage() {
  const { patientId = '' } = useParams()
  const { showToast } = useToast()

  const [history, setHistory] = useState<PatientMedicalHistoryData | null>(null)
  const [summary, setSummary] = useState<DoctorPatientSummaryData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSummarizing, setIsSummarizing] = useState(false)
  const [summaryError, setSummaryError] = useState<string | null>(null)
  const [copiedSummary, setCopiedSummary] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<'overview' | 'reports' | 'medications' | 'visits'>(
    'overview',
  )
  const [downloadingReportId, setDownloadingReportId] = useState<string | null>(null)
  const [previewDoc, setPreviewDoc] = useState<{
    title: string
    url: string
    mimeType: string
  } | null>(null)

  const refreshHistory = useCallback(
    async (background = true) => {
      if (!patientId) return
      if (background) setIsRefreshing(true)
      else setIsLoading(true)
      setErrorMessage(null)

      try {
        const response = await doctorService.getPatientHistory(patientId)
        if (response.success && response.data) {
          setHistory(response.data)
        } else {
          throw new Error(response.message || 'Unable to load patient medical history.')
        }
      } catch (error) {
        setErrorMessage(getErrorMessage(error, 'Failed to fetch patient medical history.'))
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [patientId],
  )

  useEffect(() => {
    if (!patientId) return
    let active = true
    doctorService
      .getPatientHistory(patientId)
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setHistory(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load patient medical history.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch patient medical history.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [patientId])

  useEffect(() => {
    return () => {
      if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url)
    }
  }, [previewDoc])

  const handleGenerateSummary = async () => {
    if (!patientId) return
    setIsSummarizing(true)
    setSummaryError(null)
    try {
      const response = await doctorService.getPatientSummary(patientId)
      if (response.success && response.data) {
        setSummary(response.data)
      } else {
        const msg = response.message || 'Could not generate AI patient summary.'
        setSummaryError(msg)
        showToast({
          tone: 'error',
          title: 'Summary failed',
          description: msg,
        })
      }
    } catch (error) {
      const msg = getErrorMessage(error, 'Unable to generate patient summary right now.')
      setSummaryError(msg)
      showToast({
        tone: 'error',
        title: 'Summary failed',
        description: msg,
      })
    } finally {
      setIsSummarizing(false)
    }
  }

  const handleCopySummary = async () => {
    if (!summary?.summaryText) return
    try {
      await navigator.clipboard.writeText(sanitizeDisplayText(summary.summaryText))
      setCopiedSummary(true)
      window.setTimeout(() => setCopiedSummary(false), 2000)
    } catch {
      showToast({
        tone: 'info',
        title: 'Clipboard unavailable',
        description: 'Copy text manually from the summary cards.',
      })
    }
  }

  const handlePreviewReport = async (report: MedicalReportItem) => {
    setDownloadingReportId(report.id)
    try {
      const { blob, contentType } = await patientService.downloadReportBlob(report.id)
      const url = URL.createObjectURL(blob)
      setPreviewDoc({
        title: sanitizeDisplayText(report.title, 'Patient Report'),
        url,
        mimeType: contentType || report.mimeType || report.mime_type || 'application/pdf',
      })
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Preview unavailable',
        description: getErrorMessage(error, 'Could not preview medical report.'),
      })
    } finally {
      setDownloadingReportId(null)
    }
  }

  const handleDownloadReport = async (report: MedicalReportItem) => {
    setDownloadingReportId(report.id)
    try {
      const { blob } = await patientService.downloadReportBlob(report.id)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download =
        report.originalFilename ||
        report.original_filename ||
        `${report.title || 'report'}.${(report.fileType || report.file_type || 'pdf').toLowerCase()}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Download failed',
        description: getErrorMessage(error, 'Unable to download medical report.'),
      })
    } finally {
      setDownloadingReportId(null)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const summarySections = summary?.sections
    ? [
        { label: '1. Pregnancy Overview', text: summary.sections.pregnancyOverview },
        { label: '2. Medical & Health Profile', text: summary.sections.medicalHealthProfile },
        { label: '3. Recent Symptoms & Concerns', text: summary.sections.recentSymptomsConcerns },
        {
          label: '4. Available Health Measurements',
          text: summary.sections.availableHealthMeasurements,
        },
        { label: '5. Medication & Care Schedule', text: summary.sections.medicationCareSchedule },
        { label: '6. Recent Visits & Follow-up', text: summary.sections.recentVisitsFollowup },
        { label: '7. Information Not Recorded', text: summary.sections.informationNotRecorded },
      ].filter((s) => Boolean(s.text))
    : []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Link to="/doctor/patients">
          <Button size="sm" variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to Patients
          </Button>
        </Link>
      </div>

      <PageHeader
        eyebrow={`${history?.patientIdText || `Patient #${patientId}`} · ${sanitizeDisplayText(history?.gestationalAge)}`}
        title={history?.patientName || 'Patient Medical History'}
        subtitle={sanitizeDisplayText(history?.dueDateText)}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
              onClick={() => void refreshHistory(true)}
              disabled={isRefreshing}
            >
              Refresh
            </Button>
            <Link to={`/doctor/patients/${encodeURIComponent(patientId)}/monitoring`}>
              <Button size="sm" variant="secondary" leftIcon={<Activity className="h-4 w-4" />}>
                Health Monitoring
              </Button>
            </Link>
            <Link to={`/doctor/consultations?patientId=${encodeURIComponent(patientId)}`}>
              <Button size="sm" variant="secondary" leftIcon={<MessageSquareHeart className="h-4 w-4" />}>
                Send Advice
              </Button>
            </Link>
            <Link to={`/doctor/prescriptions/new?patientId=${encodeURIComponent(patientId)}`}>
              <Button size="sm" leftIcon={<Pill className="h-4 w-4" />}>
                Issue E-Rx
              </Button>
            </Link>
          </>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshHistory(true)} />
      )}

      {/* 7-Section AI Patient Summary Card */}
      <Card className="border-[#eadce8] bg-gradient-to-br from-[#fdf8fb] via-white to-[#f6eff9] dark:border-[#3b2f45] dark:from-[#231b29] dark:via-[#1e1a24] dark:to-[#271e2f]">
        <CardHeader
          title="AI Clinical Patient Summary"
          subtitle="Structured 7-section synthesis compiled from real patient database records"
          action={
            <div className="flex flex-wrap items-center gap-2">
              {summary?.summaryText && (
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={copiedSummary ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  onClick={() => void handleCopySummary()}
                >
                  {copiedSummary ? 'Copied' : 'Copy Summary'}
                </Button>
              )}
              <Button
                size="sm"
                isLoading={isSummarizing}
                leftIcon={<Sparkles className="h-4 w-4" />}
                onClick={() => void handleGenerateSummary()}
              >
                {summary ? 'Refresh Summary' : 'Generate AI Summary'}
              </Button>
            </div>
          }
        />

        {summaryError && (
          <ErrorBanner
            message={summaryError}
            onRetry={() => void handleGenerateSummary()}
            className="mb-4"
          />
        )}

        {summary ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {summary.modelUsed && <Badge tone="purple">Model: {summary.modelUsed}</Badge>}
              {summary.generatedAt && <Badge tone="neutral">Generated: {summary.generatedAt}</Badge>}
            </div>

            {summarySections.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2">
                {summarySections.map((sec) => (
                  <div
                    key={sec.label}
                    className="rounded-xl border border-momora-border-subtle bg-white/85 p-3.5 dark:border-[#342a3d] dark:bg-[#1a1620]/80"
                  >
                    <p className="text-xs font-bold text-momora-purple dark:text-[#d4b3dc]">
                      {sec.label}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-momora-purple-text dark:text-[#ede7ef]">
                      {sanitizeDisplayText(sec.text)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="whitespace-pre-line text-sm leading-relaxed text-momora-purple-text dark:text-[#ede7ef]">
                {sanitizeDisplayText(summary.summaryText)}
              </p>
            )}
            {summary.disclaimer && (
              <p className="text-[11px] text-momora-muted dark:text-[#9c8ea7]">
                {sanitizeDisplayText(summary.disclaimer)}
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
            Click &ldquo;Generate AI Summary&rdquo; to compile pregnancy overview, recent symptoms, vitals, medications, and visit follow-ups before consultation.
          </p>
        )}
      </Card>

      {/* Clinical Records Tabs */}
      <Card className="space-y-5">
        <Tabs
          tabs={[
            { id: 'overview', label: 'Clinical Overview' },
            { id: 'reports', label: 'Medical Reports', count: history?.reports.length ?? 0 },
            { id: 'medications', label: 'Medications', count: history?.medications.length ?? 0 },
            { id: 'visits', label: 'Visit History', count: history?.visits.length ?? 0 },
          ]}
          activeId={activeTab}
          onChange={(id) => setActiveTab(id as typeof activeTab)}
        />

        {activeTab === 'overview' && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-momora-border-subtle p-4 dark:border-[#342a3d]">
              <p className="text-xs font-bold text-momora-muted uppercase dark:text-[#9c8ea7]">
                Clinical Background
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-momora-purple-text dark:text-[#ede7ef]">
                {sanitizeDisplayText(
                  history?.clinicalBackgroundText,
                  'No clinical background notes recorded yet.',
                )}
              </p>
              {history?.patientConfirmedDateText && (
                <p className="mt-3 text-xs text-momora-muted dark:text-[#9c8ea7]">
                  {sanitizeDisplayText(history.patientConfirmedDateText)}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-momora-border-subtle p-4 dark:border-[#342a3d]">
              <p className="text-xs font-bold text-momora-muted uppercase dark:text-[#9c8ea7]">
                Recent Care Record
              </p>
              <p className="mt-2 text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {sanitizeDisplayText(history?.recentCareRecordTitle, 'Latest Maternal Update')}
              </p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-momora-subtitle dark:text-[#c7bccd]">
                {sanitizeDisplayText(
                  history?.recentCareRecordDetails,
                  'No recent care summary recorded.',
                )}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div>
            {(history?.reports.length ?? 0) === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="No uploaded reports"
                description="Ultrasound and lab files uploaded by this patient will appear here."
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {(history?.reports ?? []).map((rep) => {
                  const hasFile = rep.hasFile ?? rep.has_file ?? true
                  return (
                    <div
                      key={rep.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-momora-border-subtle p-4 dark:border-[#342a3d]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                            {sanitizeDisplayText(rep.title)}
                          </h3>
                          <Badge tone="neutral">{rep.fileType || rep.file_type || 'PDF'}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-momora-purple dark:text-[#d4b3dc]">
                          {String(rep.category).replace(/_/g, ' ')}
                        </p>
                        <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                          {sanitizeDisplayText(rep.dateAndSizeText || rep.date_and_size_text)}
                        </p>
                      </div>

                      {hasFile && (
                        <div className="flex justify-end gap-2 border-t border-momora-border-subtle pt-3 dark:border-[#2e2536]">
                          <Button
                            size="sm"
                            variant="secondary"
                            isLoading={downloadingReportId === rep.id}
                            leftIcon={<Eye className="h-3.5 w-3.5" />}
                            onClick={() => void handlePreviewReport(rep)}
                          >
                            Preview
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            isLoading={downloadingReportId === rep.id}
                            leftIcon={<Download className="h-3.5 w-3.5" />}
                            onClick={() => void handleDownloadReport(rep)}
                          >
                            Download
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'medications' && (
          <div>
            {(history?.medications.length ?? 0) === 0 ? (
              <EmptyState
                icon={<Pill className="h-5 w-5" />}
                title="No recorded medications"
                description="Medications scheduled for this patient appear here."
              />
            ) : (
              <div className="space-y-2.5">
                {(history?.medications ?? []).map((med) => (
                  <div
                    key={med.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-momora-border-subtle p-3.5 dark:border-[#342a3d]"
                  >
                    <div>
                      <p className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                        {sanitizeDisplayText(med.name)}
                      </p>
                      <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                        {sanitizeDisplayText(med.dosageDetails)}
                      </p>
                    </div>
                    <Badge tone={med.isTakenToday ? 'mint' : 'amber'}>
                      {med.isTakenToday ? (
                        <>
                          <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                          Taken today
                        </>
                      ) : (
                        'Pending today'
                      )}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'visits' && (
          <div>
            {(history?.visits.length ?? 0) === 0 ? (
              <EmptyState
                icon={<Calendar className="h-5 w-5" />}
                title="No visit history yet"
                description="Past and scheduled clinic visits for this patient will appear here."
              />
            ) : (
              <div className="divide-y divide-momora-border-subtle dark:divide-[#2e2536]">
                {(history?.visits ?? []).map((visit) => (
                  <div
                    key={visit.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div>
                      <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                        {visit.date || 'Date TBD'} {visit.time ? `· ${visit.time}` : ''}
                      </p>
                      {visit.notes && (
                        <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                          {sanitizeDisplayText(visit.notes)}
                        </p>
                      )}
                    </div>
                    {visit.status && <Badge tone="purple">{visit.status}</Badge>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(previewDoc)}
        onClose={() => {
          if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url)
          setPreviewDoc(null)
        }}
        title={previewDoc?.title || 'Document Preview'}
        size="xl"
      >
        {previewDoc && (
          <div className="space-y-4">
            {previewDoc.mimeType.startsWith('image/') ? (
              <div className="flex justify-center rounded-xl bg-momora-surface-subtle p-3 dark:bg-[#141218]">
                <img
                  src={previewDoc.url}
                  alt={previewDoc.title}
                  loading="lazy"
                  decoding="async"
                  className="max-h-[70vh] rounded-lg object-contain"
                />
              </div>
            ) : (
              <iframe
                src={previewDoc.url}
                title={previewDoc.title}
                className="h-[70vh] w-full rounded-xl border border-momora-border-subtle dark:border-[#2e2536]"
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
