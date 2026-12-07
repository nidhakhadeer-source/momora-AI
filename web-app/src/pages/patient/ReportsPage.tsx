import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import {
  Download,
  Eye,
  FileText,
  FileUp,
  Image as ImageIcon,
  RefreshCw,
  Search,
  UploadCloud,
} from 'lucide-react'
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
  Select,
  Tabs,
  Textarea,
} from '@/components'
import { useDebouncedValue, useToast } from '@/hooks'
import { patientService } from '@/services'
import type { MedicalReportItem, ReportCategory } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText } from '@/utils'

export function ReportsPage() {
  const { showToast } = useToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [reports, setReports] = useState<MedicalReportItem[]>([])
  const [category, setCategory] = useState<ReportCategory>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebouncedValue(searchQuery, 200)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadCategory, setUploadCategory] = useState<ReportCategory>('ULTRASOUND')
  const [uploadDescription, setUploadDescription] = useState('')
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [previewReport, setPreviewReport] = useState<{
    title: string
    url: string
    mimeType: string
  } | null>(null)

  const refreshReports = useCallback(async (cat: ReportCategory, background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await patientService.getReports(cat)
      if (response.success && Array.isArray(response.data)) {
        setReports(response.data)
      } else {
        throw new Error(response.message || 'Unable to load medical reports.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch medical reports.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    patientService
      .getReports(category)
      .then((response) => {
        if (!active) return
        if (response.success && Array.isArray(response.data)) {
          setReports(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load medical reports.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch medical reports.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [category])

  useEffect(() => {
    return () => {
      if (previewReport?.url) {
        URL.revokeObjectURL(previewReport.url)
      }
    }
  }, [previewReport])

  const closePreview = () => {
    if (previewReport?.url) {
      URL.revokeObjectURL(previewReport.url)
    }
    setPreviewReport(null)
  }

  const handleFilePicked = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
      setUploadError('Allowed file formats: PDF, JPG, JPEG, PNG.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File exceeds maximum allowed limit of 10 MB.')
      return
    }

    setSelectedFile(file)
    setUploadError(null)
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '))
    }
  }

  const handleUploadSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedFile) {
      setUploadError('Select a PDF or image file to upload.')
      return
    }
    if (!uploadTitle.trim()) {
      setUploadError('Provide a report title.')
      return
    }
    setUploadError(null)
    setIsUploading(true)

    try {
      const response = await patientService.uploadMedicalReport({
        file: selectedFile,
        title: uploadTitle.trim(),
        category: uploadCategory,
        description: uploadDescription.trim() || undefined,
      })

      if (response.success) {
        setIsUploadOpen(false)
        setSelectedFile(null)
        setUploadTitle('')
        setUploadDescription('')
        await refreshReports(category, true)
        showToast({
          tone: 'success',
          title: 'Report uploaded',
          description: 'Your medical record is now available to your doctor.',
        })
      } else {
        setUploadError(response.message || 'Upload failed.')
      }
    } catch (error) {
      setUploadError(getErrorMessage(error, 'Failed to upload medical report.'))
    } finally {
      setIsUploading(false)
    }
  }

  const handleDownload = async (report: MedicalReportItem) => {
    setDownloadingId(report.id)
    try {
      const { blob } = await patientService.downloadReportBlob(report.id)
      const blobUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = blobUrl
      a.download =
        report.originalFilename ||
        report.original_filename ||
        `${report.title || 'report'}.${(report.fileType || report.file_type || 'pdf').toLowerCase()}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(blobUrl)
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Download failed',
        description: getErrorMessage(error, 'Unable to download report file.'),
      })
    } finally {
      setDownloadingId(null)
    }
  }

  const handlePreview = async (report: MedicalReportItem) => {
    setDownloadingId(report.id)
    try {
      const { blob, contentType } = await patientService.downloadReportBlob(report.id)
      const url = URL.createObjectURL(blob)
      setPreviewReport({
        title: sanitizeDisplayText(report.title, 'Medical Report'),
        url,
        mimeType: contentType || report.mimeType || report.mime_type || 'application/pdf',
      })
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Preview unavailable',
        description: getErrorMessage(error, 'Could not load report preview.'),
      })
    } finally {
      setDownloadingId(null)
    }
  }

  const filteredReports = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    if (!q) return reports
    return reports.filter((r) =>
      [r.title, r.category, r.originalFilename, r.original_filename, r.description, r.notes]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }, [reports, debouncedSearch])

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Medical Records"
        title="Medical Reports"
        subtitle="Upload ultrasound scans and lab results (PDF/JPG/PNG up to 10 MB), preview documents, and download records."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
              onClick={() => void refreshReports(category, true)}
              disabled={isRefreshing}
            >
              Refresh
            </Button>
            <Button size="sm" leftIcon={<FileUp className="h-4 w-4" />} onClick={() => setIsUploadOpen(true)}>
              Upload Report
            </Button>
          </>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshReports(category, true)} />
      )}

      <Card className="space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            tabs={[
              { id: 'ALL', label: 'All Reports' },
              { id: 'ULTRASOUND', label: 'Ultrasound' },
              { id: 'LAB_RESULTS', label: 'Lab Results' },
            ]}
            activeId={category}
            onChange={(id) => setCategory(id as ReportCategory)}
          />

          <div className="w-full sm:w-72">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search report titles or files..."
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
        </div>

        {filteredReports.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No reports found"
            description="Upload your ultrasound scans or lab reports so your care clinician can review them."
            action={
              <Button size="sm" leftIcon={<FileUp className="h-4 w-4" />} onClick={() => setIsUploadOpen(true)}>
                Upload First Report
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredReports.map((report) => {
              const fileType = (report.fileType || report.file_type || 'PDF').toUpperCase()
              const isImage = ['JPG', 'JPEG', 'PNG'].includes(fileType)
              const hasFile = report.hasFile ?? report.has_file ?? true
              const dateMeta = sanitizeDisplayText(
                report.dateAndSizeText || report.date_and_size_text || report.uploadDate || report.upload_date,
              )

              return (
                <div
                  key={report.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-momora-border-subtle bg-white p-4 dark:border-[#342a3d] dark:bg-[#221c29]"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
                      {isImage ? <ImageIcon className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                          {sanitizeDisplayText(report.title)}
                        </h3>
                        <Badge tone="neutral">{fileType}</Badge>
                      </div>
                      <p className="text-xs font-medium text-momora-purple dark:text-[#d4b3dc]">
                        {String(report.category).replace(/_/g, ' ')}
                      </p>
                      {dateMeta && (
                        <p className="text-xs text-momora-muted dark:text-[#b4a7be]">{dateMeta}</p>
                      )}
                      {(report.description || report.notes) && (
                        <p className="line-clamp-2 text-xs text-momora-subtitle dark:text-[#c7bccd]">
                          {sanitizeDisplayText(report.description || report.notes)}
                        </p>
                      )}
                    </div>
                  </div>

                  {hasFile ? (
                    <div className="flex flex-wrap justify-end gap-2 border-t border-momora-border-subtle pt-3 dark:border-[#2e2536]">
                      <Button
                        size="sm"
                        variant="secondary"
                        isLoading={downloadingId === report.id}
                        leftIcon={<Eye className="h-3.5 w-3.5" />}
                        onClick={() => void handlePreview(report)}
                      >
                        Preview
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        isLoading={downloadingId === report.id}
                        leftIcon={<Download className="h-3.5 w-3.5" />}
                        onClick={() => void handleDownload(report)}
                      >
                        Download
                      </Button>
                    </div>
                  ) : (
                    <p className="border-t border-momora-border-subtle pt-2.5 text-xs text-momora-muted dark:border-[#2e2536] dark:text-[#9c8ea7]">
                      Metadata entry only (no attached binary file)
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Card>

      {/* Upload Report Modal */}
      <Modal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        title="Upload Medical Report"
        subtitle="Supported formats: PDF, JPG, JPEG, PNG (max 10 MB)"
      >
        <form onSubmit={(e) => void handleUploadSubmit(e)} className="space-y-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-momora-border bg-momora-surface-subtle/60 px-6 py-7 text-center transition hover:border-momora-purple/60 dark:border-[#3d3245] dark:bg-[#241e2c]"
          >
            <UploadCloud className="h-8 w-8 text-momora-purple dark:text-[#d4b3dc]" />
            <p className="mt-2 text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
              {selectedFile ? selectedFile.name : 'Click to choose a report file'}
            </p>
            <p className="mt-1 text-xs text-momora-muted dark:text-[#b4a7be]">
              {selectedFile
                ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`
                : 'PDF documents or scan images up to 10 MB'}
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              className="hidden"
              onChange={handleFilePicked}
            />
          </div>

          <Input
            label="Report Title"
            value={uploadTitle}
            onChange={(e) => setUploadTitle(e.target.value)}
            placeholder="e.g., 24-Week Anatomy Ultrasound"
            required
          />

          <Select
            label="Report Category"
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value as ReportCategory)}
            options={[
              { label: 'Ultrasound', value: 'ULTRASOUND' },
              { label: 'Lab Results', value: 'LAB_RESULTS' },
            ]}
          />

          <Textarea
            label="Notes for Your Doctor (Optional)"
            value={uploadDescription}
            onChange={(e) => setUploadDescription(e.target.value)}
            placeholder="Add context such as clinic location or fasting lab details"
            rows={2}
          />

          {uploadError && <ErrorBanner message={uploadError} />}

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isUploading} leftIcon={<FileUp className="h-4 w-4" />}>
              Upload Report
            </Button>
          </div>
        </form>
      </Modal>

      {/* File Preview Modal */}
      <Modal
        isOpen={Boolean(previewReport)}
        onClose={closePreview}
        title={previewReport?.title || 'Document Preview'}
        size="xl"
      >
        {previewReport && (
          <div className="space-y-4">
            {previewReport.mimeType.startsWith('image/') ? (
              <div className="flex justify-center rounded-xl bg-momora-surface-subtle p-3 dark:bg-[#141218]">
                <img
                  src={previewReport.url}
                  alt={previewReport.title}
                  loading="lazy"
                  decoding="async"
                  className="max-h-[70vh] rounded-lg object-contain"
                />
              </div>
            ) : (
              <iframe
                src={previewReport.url}
                title={previewReport.title}
                className="h-[70vh] w-full rounded-xl border border-momora-border-subtle dark:border-[#2e2536]"
              />
            )}
            <div className="flex justify-end">
              <Button variant="secondary" onClick={closePreview}>
                Close Preview
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
