import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import {
  CheckCheck,
  Download,
  FileText,
  Mic,
  Paperclip,
  RefreshCw,
  Reply,
  Send,
  Square,
  Stethoscope,
  X,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorBanner,
  PageHeader,
} from '@/components'
import { useToast } from '@/hooks'
import { messagingService } from '@/services'
import type { DoctorPatientConversationData, DoctorPatientMessageItem } from '@/types'
import {
  cn,
  getErrorMessage,
  isVoiceRecordingSupported,
  resolveProtectedMediaUrl,
  sanitizeDisplayText,
  startWavRecording,
  type ActiveWavRecording,
} from '@/utils'

export function DoctorAdvicePage() {
  const { showToast } = useToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const recorderRef = useRef<ActiveWavRecording | null>(null)

  const [conversation, setConversation] = useState<DoctorPatientConversationData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [subject, setSubject] = useState('')
  const [messageText, setMessageText] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [replyTo, setReplyTo] = useState<DoctorPatientMessageItem | null>(null)

  const refreshConversation = useCallback(async (background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await messagingService.getConversation({})
      if (response.success && response.data) {
        setConversation(response.data)
      } else {
        throw new Error(response.message || 'Unable to load doctor conversation.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch clinical consultation thread.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    messagingService
      .getConversation({})
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setConversation(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load doctor conversation.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch clinical consultation thread.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel()
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation?.messages.length])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    if (!['pdf', 'jpg', 'jpeg', 'png', 'wav', 'mp3', 'm4a'].includes(ext)) {
      showToast({
        tone: 'error',
        title: 'Unsupported file type',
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
          title: 'Voice note ready',
          description: 'Voice message attached. Click Send to deliver it to your doctor.',
        })
      } catch (error) {
        showToast({
          tone: 'error',
          title: 'Recording failed',
          description: getErrorMessage(error, 'Could not finalize voice recording.'),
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
    if (!messageText.trim() && !attachment) return

    setIsSending(true)
    try {
      const response = await messagingService.sendMessage({
        doctorId: conversation?.doctorId || undefined,
        subject: subject.trim() || undefined,
        messageText: messageText.trim() || (attachment ? `Sent attachment: ${attachment.name}` : ''),
        replyToId: replyTo?.id,
        replyToText: replyTo?.messageText,
        replyToSender: replyTo?.senderName,
        file: attachment,
      })

      if (response.success) {
        setMessageText('')
        setSubject('')
        setAttachment(null)
        setReplyTo(null)
        await refreshConversation(true)
      } else {
        showToast({
          tone: 'error',
          title: 'Send failed',
          description: response.message || 'Could not deliver message.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Send failed',
        description: getErrorMessage(error, 'Unable to send message to your doctor.'),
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
        description: getErrorMessage(error, 'Unable to download attachment.'),
      })
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Care Team Messaging"
        title="Contact My Doctor"
        subtitle="Secure direct consultation thread with your assigned obstetrician."
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
            onClick={() => void refreshConversation(true)}
            disabled={isRefreshing}
          >
            Refresh
          </Button>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void refreshConversation(true)} />
      )}

      {!conversation?.hasAssignedDoctor ? (
        <EmptyState
          icon={<Stethoscope className="h-5 w-5" />}
          title="No assigned doctor yet"
          description="Your account does not currently have an assigned maternity clinician. Please contact clinic administration to link your doctor."
        />
      ) : (
        <Card padding="none" className="flex min-h-[580px] flex-col overflow-hidden">
          {/* Doctor Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-momora-border-subtle bg-[#fdf8fb] px-5 py-4 dark:border-[#2e2536] dark:bg-[#231b29]">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                  {conversation.doctorName}
                </h2>
                <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                  {sanitizeDisplayText(conversation.doctorSpecialty)} ·{' '}
                  {sanitizeDisplayText(conversation.doctorClinic)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="purple">{conversation.gestationalAge}</Badge>
              <Badge tone="neutral">{conversation.totalMessages} messages</Badge>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {conversation.messages.length === 0 ? (
              <EmptyState
                icon={<Stethoscope className="h-5 w-5" />}
                title="Start a consultation with your doctor"
                description="Send questions, symptoms, lab files, or voice notes directly to your assigned doctor."
              />
            ) : (
              conversation.messages.map((msg) => {
                const attachmentSrc = resolveProtectedMediaUrl(
                  msg.attachmentUrl || msg.attachmentPath,
                )
                return (
                  <div
                    key={msg.id}
                    className={cn('flex', msg.isFromMe ? 'justify-end' : 'justify-start')}
                  >
                    <div
                      className={cn(
                        'max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-sm sm:max-w-[72%]',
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
                        <p className="text-xs font-bold tracking-wide uppercase opacity-90">
                          {sanitizeDisplayText(msg.subject)}
                        </p>
                      )}

                      <p className="whitespace-pre-line leading-relaxed">
                        {sanitizeDisplayText(msg.messageText)}
                      </p>

                      {attachmentSrc && msg.attachmentType === 'image' && (
                        <img
                          src={attachmentSrc}
                          alt={msg.attachmentName || 'Attachment'}
                          loading="lazy"
                          decoding="async"
                          className="max-h-52 rounded-xl object-cover"
                        />
                      )}

                      {attachmentSrc && msg.attachmentType === 'audio' && (
                        <audio controls src={attachmentSrc} className="max-w-full" />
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

          {/* Composer */}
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
                <button type="button" onClick={() => setAttachment(null)} aria-label="Remove attachment">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Optional topic / subject (e.g., Lab result question)"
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
                aria-label="Attach document or media"
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip className="h-4 w-4" />
              </Button>

              {isVoiceRecordingSupported() && (
                <Button
                  type="button"
                  variant={isRecording ? 'danger' : 'secondary'}
                  size="sm"
                  aria-label={isRecording ? 'Stop voice recording' : 'Record voice note'}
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
                    ? 'Recording audio... click Stop when finished'
                    : 'Write a message to your doctor...'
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
                Send
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  )
}
