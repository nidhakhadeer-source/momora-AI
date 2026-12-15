import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CheckCheck,
  Download,
  ExternalLink,
  FileText,
  MessageSquareHeart,
  Mic,
  Paperclip,
  RefreshCw,
  Reply,
  Search,
  Send,
  Square,
  X,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorBanner,
  Input,
  PageHeader,
  SkeletonText,
} from '@/components'
import { useDebouncedValue, useToast } from '@/hooks'
import { messagingService } from '@/services'
import type {
  DoctorInboxConversationItem,
  DoctorPatientConversationData,
  DoctorPatientMessageItem,
} from '@/types'
import {
  cn,
  getErrorMessage,
  isVoiceRecordingSupported,
  resolveProtectedMediaUrl,
  sanitizeDisplayText,
  startWavRecording,
  type ActiveWavRecording,
} from '@/utils'

export function DoctorConsultationsPage() {
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const recorderRef = useRef<ActiveWavRecording | null>(null)

  const [conversations, setConversations] = useState<DoctorInboxConversationItem[]>([])
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(() => {
    const requested = Number(searchParams.get('patientId') || 0)
    return requested > 0 ? requested : null
  })
  const [thread, setThread] = useState<DoctorPatientConversationData | null>(null)

  const [isLoadingInbox, setIsLoadingInbox] = useState(true)
  const [isLoadingThread, setIsLoadingThread] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebouncedValue(searchQuery, 200)

  const [subject, setSubject] = useState('')
  const [messageText, setMessageText] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [replyTo, setReplyTo] = useState<DoctorPatientMessageItem | null>(null)

  const loadInbox = useCallback(async () => {
    const res = await messagingService.getDoctorInbox()
    if (res.success && res.data) {
      return res.data.conversations ?? []
    }
    throw new Error(res.message || 'Unable to load doctor inbox.')
  }, [])

  const loadConversation = useCallback(async (patientId: number) => {
    setIsLoadingThread(true)
    try {
      const res = await messagingService.getConversation({ patientId })
      if (res.success && res.data) {
        setThread(res.data)
      } else {
        throw new Error(res.message || 'Unable to load patient messages.')
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Thread load failed',
        description: getErrorMessage(error, 'Could not load patient conversation.'),
      })
    } finally {
      setIsLoadingThread(false)
    }
  }, [showToast])

  useEffect(() => {
    let active = true
    loadInbox()
      .then((list) => {
        if (!active) return
        setConversations(list)
        const firstId = list[0]?.patientId ?? null
        if (firstId) {
          setSelectedPatientId((prev) => prev ?? firstId)
        }
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to load consultation inbox.'))
      })
      .finally(() => {
        if (active) setIsLoadingInbox(false)
      })
    return () => {
      active = false
    }
  }, [loadInbox])

  useEffect(() => {
    if (!selectedPatientId) return
    let active = true
    messagingService
      .getConversation({ patientId: selectedPatientId })
      .then((res) => {
        if (!active) return
        if (res.success && res.data) {
          setThread(res.data)
        }
      })
      .catch(() => {
        // Ignore silent fetch errors; user can refresh
      })
    return () => {
      active = false
    }
  }, [selectedPatientId])

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel()
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [thread?.messages.length])

  const handleSelectPatient = (pid: number) => {
    setSelectedPatientId(pid)
    setReplyTo(null)
    setSearchParams({ patientId: String(pid) }, { replace: true })
  }

  const handleRefreshAll = async () => {
    try {
      const list = await loadInbox()
      setConversations(list)
      if (selectedPatientId) {
        await loadConversation(selectedPatientId)
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to refresh inbox.'))
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    if (!['pdf', 'jpg', 'jpeg', 'png', 'wav', 'mp3', 'm4a'].includes(ext)) {
      showToast({
        tone: 'error',
        title: 'Unsupported attachment',
        description: 'Allowed formats: PDF, JPG, PNG, WAV, MP3, M4A (max 10 MB).',
      })
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast({
        tone: 'error',
        title: 'File too large',
        description: 'Attachments must be 10 MB or smaller.',
      })
      return
    }
    setAttachment(file)
  }

  const handleVoiceToggle = async () => {
    if (isRecording) {
      const rec = recorderRef.current
      recorderRef.current = null
      setIsRecording(false)
      if (!rec) return
      try {
        const wav = await rec.stop()
        setAttachment(wav)
        showToast({
          tone: 'success',
          title: 'Voice note recorded',
          description: 'Audio clip attached. Press Send to deliver it.',
        })
      } catch (error) {
        showToast({
          tone: 'error',
          title: 'Recording failed',
          description: getErrorMessage(error, 'Could not finish recording.'),
        })
      }
      return
    }

    try {
      const rec = await startWavRecording()
      recorderRef.current = rec
      setIsRecording(true)
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Microphone unavailable',
        description: getErrorMessage(error, 'Check browser microphone permission.'),
      })
    }
  }

  const handleSend = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedPatientId || (!messageText.trim() && !attachment)) return

    setIsSending(true)
    try {
      const response = await messagingService.sendMessage({
        patientId: selectedPatientId,
        subject: subject.trim() || undefined,
        messageText: messageText.trim() || (attachment ? `Attachment: ${attachment.name}` : ''),
        replyToId: replyTo?.id,
        replyToText: replyTo?.messageText,
        replyToSender: replyTo?.senderName,
        saveCopy: true,
        file: attachment,
      })

      if (response.success) {
        setMessageText('')
        setSubject('')
        setAttachment(null)
        setReplyTo(null)
        await handleRefreshAll()
      } else {
        showToast({
          tone: 'error',
          title: 'Failed to send reply',
          description: response.message || 'Please try again.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Failed to send reply',
        description: getErrorMessage(error, 'Unable to deliver clinical message.'),
      })
    } finally {
      setIsSending(false)
    }
  }

  const handleDownloadAttachment = async (msg: DoctorPatientMessageItem) => {
    try {
      const { blob } = await messagingService.downloadAttachmentBlob(msg.id)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = msg.attachmentName || `attachment-${msg.id}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Download failed',
        description: getErrorMessage(error, 'Could not download attachment.'),
      })
    }
  }

  const filteredInbox = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter((c) =>
      [c.patientName, c.patientCode, c.lastMessage, c.gestationalAge]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }, [conversations, debouncedSearch])

  if (isLoadingInbox) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clinical Care"
        title="Doctor Consultations & Advice"
        subtitle="Two-way clinical messaging, voice notes, and attachment sharing with your assigned patients."
        actions={
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void handleRefreshAll()}
          >
            Refresh Inbox
          </Button>
        }
      />

      {errorMessage && <ErrorBanner message={errorMessage} onRetry={() => void handleRefreshAll()} />}

      <div className="grid gap-4 lg:grid-cols-[310px_1fr]">
        {/* Patient Conversation List */}
        <Card padding="sm" className="space-y-3">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter patients..."
            leftIcon={<Search className="h-4 w-4" />}
          />

          {filteredInbox.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-momora-muted dark:text-[#b4a7be]">
              No patient conversations match.
            </p>
          ) : (
            <div className="max-h-[540px] space-y-1.5 overflow-y-auto">
              {filteredInbox.map((conv) => {
                const active = conv.patientId === selectedPatientId
                return (
                  <button
                    key={conv.conversationId}
                    type="button"
                    onClick={() => handleSelectPatient(conv.patientId)}
                    className={cn(
                      'w-full rounded-xl border p-3 text-left transition',
                      active
                        ? 'border-momora-purple bg-momora-lavender-bg/70 dark:border-[#d4b3dc] dark:bg-[#31233e]'
                        : 'border-transparent hover:bg-momora-surface-subtle/80 dark:hover:bg-[#251f2d]',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                        {conv.patientName}
                      </p>
                      {conv.unreadCount > 0 && <Badge tone="rose">{conv.unreadCount}</Badge>}
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium text-momora-purple dark:text-[#d4b3dc]">
                      {conv.patientCode} · {conv.gestationalAge}
                    </p>
                    <p className="mt-1 truncate text-xs text-momora-muted dark:text-[#b4a7be]">
                      {sanitizeDisplayText(conv.lastMessage, 'No messages yet')}
                    </p>
                  </button>
                )
              })}
            </div>
          )}
        </Card>

        {/* Conversation Thread */}
        <Card padding="none" className="flex min-h-[580px] flex-col overflow-hidden">
          {!selectedPatientId ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <EmptyState
                icon={<MessageSquareHeart className="h-5 w-5" />}
                title="Select a patient thread"
                description="Choose a patient on the left to review their questions and send clinical advice."
              />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-momora-border-subtle bg-[#fdf8fb] px-5 py-4 dark:border-[#2e2536] dark:bg-[#231b29]">
                <div>
                  <h2 className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                    {thread?.patientName || 'Patient Thread'}
                  </h2>
                  <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                    {thread?.patientCode} · {sanitizeDisplayText(thread?.gestationalAge)} ·{' '}
                    {sanitizeDisplayText(thread?.dueDateText)}
                  </p>
                </div>

                <Link to={`/doctor/patients/${encodeURIComponent(selectedPatientId)}`}>
                  <Button
                    size="sm"
                    variant="secondary"
                    rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                  >
                    Patient History
                  </Button>
                </Link>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                {isLoadingThread && !thread ? (
                  <div className="space-y-4 py-2">
                    <SkeletonText lines={5} />
                    <SkeletonText lines={4} />
                  </div>
                ) : (thread?.messages.length ?? 0) === 0 ? (
                  <EmptyState
                    icon={<MessageSquareHeart className="h-5 w-5" />}
                    title="No messages in this thread yet"
                    description="Write an initial clinical note or guidance message below."
                  />
                ) : (
                  (thread?.messages ?? []).map((msg) => {
                    const src = resolveProtectedMediaUrl(msg.attachmentUrl || msg.attachmentPath)
                    return (
                      <div
                        key={msg.id}
                        className={cn('flex', msg.isFromMe ? 'justify-end' : 'justify-start')}
                      >
                        <div
                          className={cn(
                            'max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-sm sm:max-w-[74%]',
                            msg.isFromMe
                              ? 'bg-momora-purple text-white dark:bg-[#5c3e66]'
                              : 'border border-momora-border-subtle bg-momora-surface-subtle/70 text-momora-purple-text dark:border-[#342a3d] dark:bg-[#241e2c] dark:text-[#ede7ef]',
                          )}
                        >
                          {msg.replyToText && (
                            <div className="rounded-lg border-l-2 border-white/60 bg-black/10 px-2.5 py-1.5 text-xs opacity-90 dark:bg-white/10">
                              <p className="font-semibold">{msg.replyToSender || 'Reply'}</p>
                              <p className="truncate">{sanitizeDisplayText(msg.replyToText)}</p>
                            </div>
                          )}

                          {msg.subject && (
                            <p className="text-xs font-bold uppercase opacity-90">
                              {sanitizeDisplayText(msg.subject)}
                            </p>
                          )}

                          <p className="whitespace-pre-line leading-relaxed">
                            {sanitizeDisplayText(msg.messageText)}
                          </p>

                          {src && msg.attachmentType === 'image' && (
                            <img
                              src={src}
                              alt={msg.attachmentName || 'Attachment'}
                              loading="lazy"
                              decoding="async"
                              className="max-h-52 rounded-xl object-cover"
                            />
                          )}

                          {src && msg.attachmentType === 'audio' && (
                            <audio controls src={src} className="max-w-full" />
                          )}

                          {(msg.attachmentPath || msg.attachmentName) && (
                            <button
                              type="button"
                              onClick={() => void handleDownloadAttachment(msg)}
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition',
                                msg.isFromMe
                                  ? 'bg-white/15 text-white hover:bg-white/25'
                                  : 'bg-white text-momora-purple hover:bg-momora-lavender-bg dark:bg-[#1a1620] dark:text-[#d4b3dc]',
                              )}
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span>{msg.attachmentName || 'Download attachment'}</span>
                              <Download className="h-3 w-3" />
                            </button>
                          )}

                          <div className="flex items-center justify-between gap-4 pt-1 text-[10px] opacity-80">
                            <span>
                              {msg.timeFormatted} · {msg.dateFormatted}
                              {msg.isFromMe && msg.isRead && (
                                <CheckCheck className="ml-1 inline h-3 w-3" />
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={() => setReplyTo(msg)}
                              className="inline-flex items-center gap-1 font-semibold hover:underline"
                            >
                              <Reply className="h-3 w-3" />
                              Reply
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={(e) => void handleSend(e)}
                className="space-y-3 border-t border-momora-border-subtle bg-white p-4 dark:border-[#2e2536] dark:bg-[#1f1a24]"
              >
                {replyTo && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle px-3 py-2 text-xs dark:border-[#3d3245] dark:bg-[#28212f]">
                    <div className="min-w-0">
                      <p className="font-semibold text-momora-purple dark:text-[#d4b3dc]">
                        Replying to {replyTo.senderName}
                      </p>
                      <p className="truncate text-momora-muted dark:text-[#b4a7be]">
                        {sanitizeDisplayText(replyTo.messageText)}
                      </p>
                    </div>
                    <button type="button" onClick={() => setReplyTo(null)} aria-label="Clear reply">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {attachment && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle px-3 py-1.5 text-xs dark:border-[#3d3245] dark:bg-[#28212f]">
                    <Paperclip className="h-3.5 w-3.5 text-momora-purple" />
                    <span className="max-w-[240px] truncate font-medium">{attachment.name}</span>
                    <button type="button" onClick={() => setAttachment(null)} aria-label="Clear file">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Optional clinical advice subject (also saves to care record)"
                  className="w-full rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/40 px-3.5 py-2 text-xs text-momora-purple-text focus:border-momora-purple focus:outline-none dark:border-[#342a3d] dark:bg-[#241e2c] dark:text-[#ede7ef]"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.wav,.mp3,.m4a"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    aria-label="Attach file"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>

                  {isVoiceRecordingSupported() && (
                    <Button
                      type="button"
                      variant={isRecording ? 'danger' : 'secondary'}
                      size="sm"
                      aria-label={isRecording ? 'Stop recording' : 'Record audio note'}
                      onClick={() => void handleVoiceToggle()}
                    >
                      {isRecording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    </Button>
                  )}

                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder={
                      isRecording
                        ? 'Recording clinical voice note... click Stop to attach'
                        : 'Type clinical advice or response...'
                    }
                    disabled={isSending || isRecording}
                    className="min-w-[200px] flex-1 rounded-xl border border-momora-border bg-white px-4 py-2.5 text-sm text-momora-purple-text placeholder:text-momora-muted/75 focus:border-momora-purple focus:outline-none dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#ede7ef]"
                  />

                  <Button
                    type="submit"
                    size="sm"
                    isLoading={isSending}
                    disabled={isRecording || (!messageText.trim() && !attachment)}
                    rightIcon={<Send className="h-4 w-4" />}
                  >
                    Send Advice
                  </Button>
                </div>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
