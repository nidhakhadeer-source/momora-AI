import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Apple,
  Check,
  ClipboardList,
  Copy,
  ImagePlus,
  Info,
  Lightbulb,
  MessageSquarePlus,
  Mic,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  Stethoscope,
  X,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  ErrorBanner,
  Modal,
} from '@/components'
import { useToast } from '@/hooks'
import { aiService } from '@/services'
import type { ChatMessage } from '@/types'
import {
  cn,
  getErrorMessage,
  isVoiceRecordingSupported,
  resolveMediaUrl,
  sanitizeDisplayText,
  startWavRecording,
  type ActiveWavRecording,
} from '@/utils'

interface CuratedSuggestion {
  title: string
  subtitle: string
  category: string
}

const CURATED_SUGGESTIONS: CuratedSuggestion[] = [
  {
    title: 'Healthy Indian meals',
    subtitle: 'Idli with sambar, dosa, dal & paneer ideas',
    category: 'Nutrition',
  },
  {
    title: 'Morning sickness relief',
    subtitle: 'Gentle tips for nausea, acidity & hydration',
    category: 'Comfort',
  },
  {
    title: 'Ragi & iron nutrition',
    subtitle: 'Wholesome grains, lentils & spinach benefits',
    category: 'Micronutrients',
  },
  {
    title: 'Safe pregnancy stretches',
    subtitle: 'Pelvic comfort & gentle maternal movement',
    category: 'Movement',
  },
]

interface FormattedAnswerBlock {
  title?: string
  paragraphs: string[]
  bullets: string[]
  kind: 'warning' | 'food' | 'knowledge' | 'suggestion' | 'standard'
}

interface PendingFailedSubmission {
  conversationId: string
  message: string
  image: File | null
  audio: File | null
}

function stripMarkdownSymbols(raw: string): string {
  return sanitizeDisplayText(raw)
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^[\s]*[-*]\s+/gm, '• ')
    .trim()
}

function parseAiResponseIntoBlocks(
  rawText: string,
  legacyBullets: string[] = [],
): FormattedAnswerBlock[] {
  const clean = stripMarkdownSymbols(rawText)
  if (!clean && legacyBullets.length === 0) return []

  const lines = clean.split(/\r?\n/)
  const blocks: FormattedAnswerBlock[] = []

  let currentTitle: string | undefined
  let currentKind: FormattedAnswerBlock['kind'] = 'standard'
  let currentParagraphs: string[] = []
  let currentBullets: string[] = []

  const flushCurrent = () => {
    if (currentTitle || currentParagraphs.length > 0 || currentBullets.length > 0) {
      blocks.push({
        title: currentTitle,
        paragraphs: currentParagraphs,
        bullets: currentBullets,
        kind: currentKind,
      })
      currentTitle = undefined
      currentKind = 'standard'
      currentParagraphs = []
      currentBullets = []
    }
  }

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue

    const lower = trimmed.toLowerCase().replace(/:$/, '')
    const isSectionHeader =
      lower.startsWith('what you should know') ||
      lower.startsWith('helpful suggestions') ||
      lower.startsWith('practical suggestions') ||
      lower.includes('indian food') ||
      lower.startsWith('food suggestions') ||
      lower.startsWith('diet suggestions') ||
      lower.includes('contact your doctor') ||
      lower.includes('call your doctor') ||
      lower.includes('seek medical') ||
      lower.includes('medical warning') ||
      lower.includes('urgent medical notice') ||
      lower.startsWith('clinical measurements') ||
      lower.startsWith('educational developmental milestones') ||
      (trimmed.endsWith(':') &&
        trimmed.length >= 4 &&
        trimmed.length <= 50 &&
        !trimmed.startsWith('•') &&
        !trimmed.startsWith('-'))

    if (isSectionHeader) {
      flushCurrent()
      currentTitle = trimmed.replace(/:$/, '').trim()
      if (
        lower.includes('doctor') ||
        lower.includes('medical') ||
        lower.includes('warning') ||
        lower.includes('urgent')
      ) {
        currentKind = 'warning'
      } else if (
        lower.includes('food') ||
        lower.includes('indian') ||
        lower.includes('diet') ||
        lower.includes('nutrition')
      ) {
        currentKind = 'food'
      } else if (lower.includes('know') || lower.includes('clinical') || lower.includes('milestone')) {
        currentKind = 'knowledge'
      } else if (lower.includes('suggestion') || lower.includes('tip')) {
        currentKind = 'suggestion'
      } else {
        currentKind = 'standard'
      }
    } else if (trimmed.startsWith('•') || trimmed.startsWith('-') || trimmed.startsWith('*')) {
      const bulletText = trimmed.replace(/^[•\-*\s]+/, '').trim()
      if (bulletText) currentBullets.push(bulletText)
    } else {
      currentParagraphs.push(trimmed)
    }
  }

  flushCurrent()

  if (legacyBullets.length > 0 && blocks.every((b) => b.bullets.length === 0)) {
    const uniqueBullets = legacyBullets
      .map((b) => stripMarkdownSymbols(b))
      .filter((b) => b && !clean.toLowerCase().includes(b.toLowerCase()))
    if (uniqueBullets.length > 0) {
      blocks.push({
        title: 'Helpful suggestions',
        paragraphs: [],
        bullets: uniqueBullets,
        kind: 'suggestion',
      })
    }
  }

  return blocks
}

export function AiChatPage() {
  const { showToast } = useToast()
  const imageInputRef = useRef<HTMLInputElement | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const recorderRef = useRef<ActiveWavRecording | null>(null)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [activeConvId, setActiveConvId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [sendingMode, setSendingMode] = useState<'text' | 'image' | 'voice'>('text')
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [sendError, setSendError] = useState<string | null>(null)
  const [failedSubmission, setFailedSubmission] = useState<PendingFailedSubmission | null>(null)

  const [promptText, setPromptText] = useState('')
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null)
  const [recordedAudioFile, setRecordedAudioFile] = useState<File | null>(null)
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null)
  const latestImageUrlRef = useRef<string | null>(null)
  const latestAudioUrlRef = useRef<string | null>(null)

  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)

  useEffect(() => {
    latestImageUrlRef.current = imagePreviewUrl
  }, [imagePreviewUrl])

  useEffect(() => {
    latestAudioUrlRef.current = recordedAudioUrl
  }, [recordedAudioUrl])

  const reloadMessages = useCallback(async (background = true) => {
    if (background) setIsRefreshing(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await aiService.getChatMessages(undefined, 150)
      if (response.success && Array.isArray(response.data)) {
        setMessages(response.data)
      } else {
        throw new Error(response.message || 'Unable to load chat history.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch AI chat history.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    aiService
      .getChatMessages(undefined, 150)
      .then((response) => {
        if (!active) return
        if (response.success && Array.isArray(response.data)) {
          setMessages(response.data)
          const latestConv =
            response.data.length > 0
              ? response.data[response.data.length - 1]?.conversation_id ?? null
              : null
          setActiveConvId(latestConv)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load chat history.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch AI chat history.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!isRecording) return
    const timer = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isRecording])

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel()
      if (latestImageUrlRef.current) URL.revokeObjectURL(latestImageUrlRef.current)
      if (latestAudioUrlRef.current) URL.revokeObjectURL(latestAudioUrlRef.current)
    }
  }, [])

  const conversations = useMemo(() => {
    const map = new Map<string, { id: string; title: string; count: number; lastText: string }>()
    messages.forEach((msg) => {
      const cid = msg.conversation_id || 'default'
      const existing = map.get(cid)
      if (existing) {
        existing.count += 1
        existing.lastText = stripMarkdownSymbols(msg.text)
      } else {
        map.set(cid, {
          id: cid,
          title: stripMarkdownSymbols(msg.text).slice(0, 42) || 'Pregnancy Consultation',
          count: 1,
          lastText: stripMarkdownSymbols(msg.text),
        })
      }
    })
    return Array.from(map.values()).reverse()
  }, [messages])

  const visibleMessages = useMemo(() => {
    if (!activeConvId) return []
    return messages.filter((m) => (m.conversation_id || 'default') === activeConvId)
  }, [messages, activeConvId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [visibleMessages.length, isSending])

  const clearPendingAttachments = () => {
    setSelectedImage(null)
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl)
      setImagePreviewUrl(null)
    }
    setRecordedAudioFile(null)
    if (recordedAudioUrl) {
      URL.revokeObjectURL(recordedAudioUrl)
      setRecordedAudioUrl(null)
    }
  }

  const handleStartNewChat = () => {
    setActiveConvId(`conv_${Date.now()}`)
    setPromptText('')
    setSendError(null)
    setFailedSubmission(null)
    clearPendingAttachments()
  }

  const handlePickImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast({
        tone: 'error',
        title: 'Unsupported image format',
        description: 'Upload a JPG, PNG, or WEBP image (max 5 MB).',
      })
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast({
        tone: 'error',
        title: 'Image too large',
        description: 'Images must be 5 MB or smaller.',
      })
      return
    }
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl)
    setSelectedImage(file)
    setImagePreviewUrl(URL.createObjectURL(file))
  }

  const handleToggleVoice = async () => {
    if (isRecording) {
      const recorder = recorderRef.current
      recorderRef.current = null
      setIsRecording(false)
      if (!recorder) return

      setIsTranscribing(true)
      try {
        const wavFile = await recorder.stop()
        if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl)
        setRecordedAudioFile(wavFile)
        setRecordedAudioUrl(URL.createObjectURL(wavFile))

        const response = await aiService.transcribeAudio(wavFile)
        if (response.success && response.data?.text?.trim()) {
          const transcript = response.data.text.trim()
          setPromptText((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript))
          showToast({
            tone: 'success',
            title: 'Voice transcribed via Vosk STT',
            description: 'Review your question below and click Send.',
          })
        } else {
          showToast({
            tone: 'info',
            title: 'Voice clip attached',
            description:
              response.data?.error || 'Could not auto-transcribe; you can still send the voice note directly.',
          })
        }
      } catch (error) {
        showToast({
          tone: 'error',
          title: 'Speech transcription error',
          description: getErrorMessage(error, 'Unable to reach speech transcription endpoint.'),
        })
      } finally {
        setIsTranscribing(false)
      }
      return
    }

    try {
      const activeRecorder = await startWavRecording()
      recorderRef.current = activeRecorder
      setRecordingSeconds(0)
      setIsRecording(true)
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Microphone unavailable',
        description: getErrorMessage(error, 'Check browser microphone permission.'),
      })
    }
  }

  const submitQuery = async (payload: PendingFailedSubmission, skipOptimisticUser = false) => {
    const trimmed = payload.message.trim()
    if (!trimmed && !payload.image && !payload.audio) return
    if (trimmed.length > 1000) {
      setSendError('Question must be 1000 characters or fewer.')
      return
    }

    const displayUserText =
      trimmed ||
      (payload.audio ? 'Voice note' : 'Please analyze this image and explain any pregnancy considerations.')

    setSendError(null)
    setFailedSubmission(null)
    setSendingMode(payload.image ? 'image' : payload.audio ? 'voice' : 'text')
    setIsSending(true)

    const tempUserId = `temp_user_${Date.now()}`
    if (!skipOptimisticUser) {
      const optimisticUser: ChatMessage = {
        id: tempUserId,
        conversation_id: payload.conversationId,
        sender: 'USER',
        text: displayUserText,
        image_url: payload.image ? imagePreviewUrl : null,
        audio_url: payload.audio ? recordedAudioUrl : null,
        timestampText: 'You · Sending...',
      }
      setMessages((prev) => [...prev, optimisticUser])
      setActiveConvId(payload.conversationId)
      setPromptText('')
      setSelectedImage(null)
      setImagePreviewUrl(null)
      setRecordedAudioFile(null)
      setRecordedAudioUrl(null)
    }

    try {
      const response = await aiService.sendMessage({
        message: trimmed,
        conversationId: payload.conversationId,
        image: payload.image,
        audio: payload.audio,
      })

      if (response.success && response.data) {
        const aiPayload = response.data
        const resolvedConv = aiPayload.conversation_id || payload.conversationId
        setActiveConvId(resolvedConv)

        const aiMsg: ChatMessage = {
          id: String(aiPayload.response_id || `ai_${Date.now()}`),
          conversation_id: resolvedConv,
          sender: 'AI',
          text: aiPayload.text || '',
          bulletPoints: aiPayload.bulletPoints ?? [],
          footerNote: aiPayload.footerNote ?? null,
          timestampText: aiPayload.timestampText || 'Momora AI · Just now',
          created_at: aiPayload.created_at ?? null,
          is_emergency: Boolean(aiPayload.is_emergency),
          is_pregnancy_related: aiPayload.is_pregnancy_related ?? true,
          provider: aiPayload.provider ?? null,
        }

        setMessages((prev) => {
          const reconciled = prev.map((m) =>
            m.id === tempUserId
              ? {
                  ...m,
                  id: String(aiPayload.question_id || m.id),
                  conversation_id: resolvedConv,
                  image_url: aiPayload.image_url || m.image_url,
                  audio_url: aiPayload.audio_url || m.audio_url,
                  timestampText: 'You · Sent',
                }
              : m,
          )
          return [...reconciled, aiMsg]
        })
      } else {
        throw new Error(response.message || 'Momora AI could not generate a response.')
      }
    } catch (error) {
      const msg = getErrorMessage(
        error,
        'Unable to reach Momora AI assistant service. Verify FastAPI & Ollama are running.',
      )
      setSendError(msg)
      setFailedSubmission(payload)
      setMessages((prev) =>
        prev.map((m) => (m.id === tempUserId ? { ...m, timestampText: 'You · Not delivered' } : m)),
      )
    } finally {
      setIsSending(false)
    }
  }

  const handleFormSubmit = (event?: FormEvent, customSuggestion?: string) => {
    event?.preventDefault()
    if (isSending) return
    const text = customSuggestion ?? promptText
    const convId = activeConvId || `conv_${Date.now()}`
    void submitQuery({
      conversationId: convId,
      message: text,
      image: customSuggestion ? null : selectedImage,
      audio: customSuggestion ? null : recordedAudioFile,
    })
  }

  const handleCopyAnswer = async (msg: ChatMessage) => {
    const parts = [stripMarkdownSymbols(msg.text)]
    if (msg.bulletPoints && msg.bulletPoints.length > 0) {
      parts.push(msg.bulletPoints.map((b) => `• ${stripMarkdownSymbols(b)}`).join('\n'))
    }
    if (msg.footerNote) {
      parts.push(`Note: ${stripMarkdownSymbols(msg.footerNote)}`)
    }
    try {
      await navigator.clipboard.writeText(parts.filter(Boolean).join('\n\n'))
      setCopiedId(msg.id)
      window.setTimeout(() => setCopiedId((curr) => (curr === msg.id ? null : curr)), 2000)
    } catch {
      showToast({
        tone: 'info',
        title: 'Clipboard unavailable',
        description: 'Copy text manually from the response card.',
      })
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold tracking-[0.12em] text-momora-purple uppercase dark:text-[#d4b3dc]">
              Local SLM Companion · Qwen 2.5 3B &amp; LLaVA Vision
            </p>
          </div>
          <h1 className="text-2xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
            AI Pregnancy Chat
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />}
            onClick={() => void reloadMessages(true)}
            disabled={isRefreshing || isSending}
          >
            Refresh
          </Button>
          <Button
            size="sm"
            leftIcon={<MessageSquarePlus className="h-4 w-4" />}
            onClick={handleStartNewChat}
          >
            New Chat
          </Button>
        </div>
      </div>

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void reloadMessages(true)} />
      )}

      <div className="grid gap-4 lg:grid-cols-[270px_1fr]">
        {/* Conversation History Sidebar */}
        <Card padding="sm" className="h-fit space-y-3">
          <div className="flex items-center justify-between px-2">
            <p className="text-xs font-bold tracking-wider text-momora-muted uppercase dark:text-[#9c8ea7]">
              Sessions ({conversations.length})
            </p>
          </div>
          {conversations.length === 0 ? (
            <p className="px-2 py-4 text-xs text-momora-muted dark:text-[#b4a7be]">
              Start a conversation to store and revisit sessions here.
            </p>
          ) : (
            <div className="max-h-72 space-y-1.5 overflow-y-auto lg:max-h-[560px]">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    setActiveConvId(conv.id)
                    setSendError(null)
                    setFailedSubmission(null)
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition',
                    activeConvId === conv.id
                      ? 'bg-momora-lavender-bg font-semibold text-momora-purple-dark dark:bg-[#31233e] dark:text-[#f1e7f5]'
                      : 'text-momora-subtitle hover:bg-momora-surface-subtle dark:text-[#c7bccd] dark:hover:bg-[#251f2d]',
                  )}
                >
                  <span className="truncate">{conv.title}</span>
                  <Badge tone="neutral">{conv.count}</Badge>
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Active Thread & Multimodal Composer */}
        <Card padding="none" className="flex min-h-[600px] flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-momora-border-subtle bg-[#fdf8fb] px-5 py-3 text-xs text-momora-muted dark:border-[#2e2536] dark:bg-[#231b29] dark:text-[#b4a7be]">
            <span className="inline-flex items-center gap-2 font-medium">
              <ShieldAlert className="h-4 w-4 text-momora-rose" />
              Educational guidance grounded in your saved pregnancy profile. Always consult your obstetrician for clinical care.
            </span>
            <Badge tone="purple">Ollama Local SLM</Badge>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {visibleMessages.length === 0 && !isSending ? (
              <div className="mx-auto max-w-2xl space-y-6 py-6 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#eadce8] bg-momora-lavender-bg text-momora-purple dark:border-[#3d3245] dark:bg-[#31233e] dark:text-[#d4b3dc]">
                  <Sparkles className="h-7 w-7" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
                    Hello, Mama
                  </h2>
                  <p className="text-xs leading-relaxed text-momora-muted dark:text-[#b4a7be]">
                    Ask Momora AI about prenatal Indian nutrition, trimester milestones, comforting remedies, or upload a meal/scan image or WAV voice note.
                  </p>
                </div>

                <div className="grid gap-3 text-left sm:grid-cols-2">
                  {CURATED_SUGGESTIONS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => handleFormSubmit(undefined, item.title)}
                      className="flex flex-col justify-between gap-1.5 rounded-2xl border border-momora-border-subtle bg-white p-4 transition hover:border-momora-purple/40 hover:bg-momora-lavender-bg/25 dark:border-[#342a3d] dark:bg-[#221c29] dark:hover:bg-[#2c2334]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                          {item.title}
                        </span>
                        <Badge tone="purple">{item.category}</Badge>
                      </div>
                      <span className="text-xs text-momora-muted dark:text-[#b4a7be]">
                        {item.subtitle}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              visibleMessages.map((msg) => {
                const isUser = msg.sender === 'USER'
                const imgSrc = resolveMediaUrl(msg.image_url)
                const audioSrc = resolveMediaUrl(msg.audio_url)

                if (isUser) {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] space-y-2 rounded-2xl rounded-tr-sm border border-[#e9d8e7] bg-[#f8eff5] px-4 py-3 text-sm text-momora-purple-text sm:max-w-[75%] dark:border-[#493654] dark:bg-[#32243a] dark:text-[#ede7ef]">
                        {imgSrc && (
                          <button
                            type="button"
                            onClick={() => setLightboxUrl(imgSrc)}
                            className="block overflow-hidden rounded-xl"
                          >
                            <img
                              src={imgSrc}
                              alt="Uploaded maternal context"
                              loading="lazy"
                              decoding="async"
                              className="max-h-56 rounded-xl object-cover"
                            />
                          </button>
                        )}
                        {audioSrc && <audio controls src={audioSrc} className="max-w-full" />}
                        {msg.text && (
                          <p className="whitespace-pre-line leading-relaxed">
                            {stripMarkdownSymbols(msg.text)}
                          </p>
                        )}
                        <p className="text-right text-[10px] text-momora-muted dark:text-[#b4a7be]">
                          {sanitizeDisplayText(msg.timestampText)}
                        </p>
                      </div>
                    </div>
                  )
                }

                const blocks = parseAiResponseIntoBlocks(msg.text, msg.bulletPoints ?? [])
                const isEmergencyMsg =
                  Boolean(msg.is_emergency) ||
                  msg.text.toLowerCase().includes('urgent medical notice')

                return (
                  <div key={msg.id} className="flex justify-start">
                    <div
                      className={cn(
                        'w-full max-w-[92%] space-y-3 rounded-2xl rounded-tl-sm border p-4 text-sm sm:max-w-[82%]',
                        isEmergencyMsg
                          ? 'border-[#fecaca] bg-[#fff5f5] dark:border-[#63292e] dark:bg-[#2d1a1d]'
                          : 'border-momora-border-subtle bg-white dark:border-[#342a3d] dark:bg-[#221c29]',
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-momora-lavender-bg text-momora-purple dark:bg-[#3b2745] dark:text-[#d4b3dc]">
                            {isEmergencyMsg ? (
                              <AlertTriangle className="h-3.5 w-3.5 text-[#c62828]" />
                            ) : (
                              <Sparkles className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <span className="text-xs font-bold text-momora-purple-text dark:text-[#ede7ef]">
                            Momora AI
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {isEmergencyMsg ? (
                            <Badge tone="danger">Urgent Clinical Notice</Badge>
                          ) : msg.is_pregnancy_related === false ? (
                            <Badge tone="amber">Scope Reminder</Badge>
                          ) : (
                            <Badge tone="purple">Wellness Guide</Badge>
                          )}
                        </div>
                      </div>

                      {blocks.length === 0 ? (
                        <p className="whitespace-pre-line leading-relaxed text-momora-purple-text dark:text-[#ede7ef]">
                          {stripMarkdownSymbols(msg.text)}
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {blocks.map((block, idx) => {
                            const SectionIcon =
                              block.kind === 'warning'
                                ? Stethoscope
                                : block.kind === 'food'
                                  ? Apple
                                  : block.kind === 'knowledge'
                                    ? ClipboardList
                                    : block.kind === 'suggestion'
                                      ? Lightbulb
                                      : Sparkles

                            return (
                              <div
                                key={`${msg.id}-blk-${idx}`}
                                className={cn(
                                  'space-y-2 rounded-xl p-3',
                                  block.kind === 'warning'
                                    ? 'border border-[#fecaca] bg-[#fff5f5] dark:border-[#63292e] dark:bg-[#2d1a1d]'
                                    : block.kind === 'food'
                                      ? 'border border-[#cbe8d9] bg-[#f4fbf7] dark:border-[#244333] dark:bg-[#192821]'
                                      : block.title
                                        ? 'border border-momora-border-subtle bg-momora-surface-subtle/50 dark:border-[#342a3d] dark:bg-[#1a1620]'
                                        : 'p-0',
                                )}
                              >
                                {block.title && (
                                  <p
                                    className={cn(
                                      'flex items-center gap-1.5 text-xs font-bold',
                                      block.kind === 'warning'
                                        ? 'text-[#b71c1c] dark:text-[#f87171]'
                                        : block.kind === 'food'
                                          ? 'text-[#24573e] dark:text-[#8fd4ae]'
                                          : 'text-momora-purple dark:text-[#d4b3dc]',
                                    )}
                                  >
                                    <SectionIcon className="h-3.5 w-3.5 shrink-0" />
                                    {block.title}
                                  </p>
                                )}

                                {block.paragraphs.map((p, pIdx) => (
                                  <p
                                    key={pIdx}
                                    className="leading-relaxed text-momora-purple-text dark:text-[#ede7ef]"
                                  >
                                    {p}
                                  </p>
                                ))}

                                {block.bullets.length > 0 && (
                                  <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-momora-purple-text dark:text-[#ede7ef]">
                                    {block.bullets.map((b, bIdx) => (
                                      <li key={bIdx}>{b}</li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}

                      {isEmergencyMsg && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#fecaca] bg-white px-3.5 py-2.5 text-xs dark:border-[#63292e] dark:bg-[#1f1a24]">
                          <span className="font-semibold text-[#b71c1c] dark:text-[#f87171]">
                            Please contact your obstetrician or visit maternity triage right away.
                          </span>
                          <Link to="/patient/doctor-advice">
                            <Button size="sm" variant="danger">
                              Contact My Doctor
                            </Button>
                          </Link>
                        </div>
                      )}

                      {msg.footerNote && (
                        <div className="flex items-start gap-2 rounded-xl border border-momora-border-subtle bg-[#faf4f7] px-3 py-2 text-[11px] text-momora-subtitle dark:border-[#342a3d] dark:bg-[#1a1620] dark:text-[#b4a7be]">
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-momora-purple dark:text-[#d4b3dc]" />
                          <span>{stripMarkdownSymbols(msg.footerNote)}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between border-t border-momora-border-subtle pt-2 text-[10.5px] text-momora-muted dark:border-[#2e2536] dark:text-[#9c8ea7]">
                        <span>{sanitizeDisplayText(msg.timestampText)}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopyAnswer(msg)}
                          className="inline-flex items-center gap-1 font-semibold hover:text-momora-purple dark:hover:text-[#d4b3dc]"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-[#2e6f4e]" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })
            )}

            {/* Calm Typing / Inference Indicator */}
            {isSending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-tl-sm border border-momora-border-subtle bg-white px-4 py-3 text-xs text-momora-muted dark:border-[#342a3d] dark:bg-[#221c29] dark:text-[#b4a7be]">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-momora-purple dark:bg-[#d4b3dc]" />
                  <span>
                    {sendingMode === 'image'
                      ? 'Analyzing image with Momora Vision (llava-phi3)...'
                      : 'Momora AI (qwen2.5:3b) is preparing educational guidance...'}
                  </span>
                </div>
              </div>
            )}

            {/* Inline Retry Banner on Failed Submission */}
            {sendError && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#fecaca] bg-[#fff5f5] px-4 py-3 text-xs dark:border-[#63292e] dark:bg-[#2d1a1d]">
                <span className="font-medium text-[#991b1b] dark:text-[#fecaca]">{sendError}</span>
                {failedSubmission && (
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                    onClick={() => void submitQuery(failedSubmission, true)}
                  >
                    Retry Query
                  </Button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => handleFormSubmit(e)}
            className="space-y-3 border-t border-momora-border-subtle bg-white p-4 dark:border-[#2e2536] dark:bg-[#1f1a24]"
          >
            {(imagePreviewUrl || recordedAudioUrl) && (
              <div className="flex flex-wrap items-center gap-2">
                {imagePreviewUrl && selectedImage && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle px-3 py-1.5 text-xs dark:border-[#3d3245] dark:bg-[#28212f]">
                    <img
                      src={imagePreviewUrl}
                      alt="Selected preview"
                      className="h-8 w-8 rounded object-cover"
                    />
                    <span className="max-w-[200px] truncate font-medium">{selectedImage.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(imagePreviewUrl)
                        setImagePreviewUrl(null)
                        setSelectedImage(null)
                      }}
                      aria-label="Remove image"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {recordedAudioUrl && recordedAudioFile && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle px-3 py-1.5 text-xs dark:border-[#3d3245] dark:bg-[#28212f]">
                    <audio controls src={recordedAudioUrl} className="h-8 max-w-[220px]" />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(recordedAudioUrl)
                        setRecordedAudioUrl(null)
                        setRecordedAudioFile(null)
                      }}
                      aria-label="Remove voice note"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handlePickImage}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                aria-label="Attach image"
                disabled={isSending || isRecording}
                onClick={() => imageInputRef.current?.click()}
              >
                <ImagePlus className="h-4 w-4" />
              </Button>

              {isVoiceRecordingSupported() && (
                <Button
                  type="button"
                  variant={isRecording ? 'danger' : 'secondary'}
                  size="sm"
                  isLoading={isTranscribing}
                  disabled={isSending}
                  aria-label={isRecording ? 'Stop recording' : 'Record voice question'}
                  onClick={() => void handleToggleVoice()}
                >
                  {isRecording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </Button>
              )}

              <input
                type="text"
                maxLength={1000}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder={
                  isRecording
                    ? `Recording WAV (${recordingSeconds}s)... click Stop to transcribe`
                    : isTranscribing
                      ? 'Transcribing speech with Vosk STT...'
                      : 'Ask Momora AI a pregnancy question (up to 1000 chars)...'
                }
                disabled={isSending || isRecording}
                className="min-w-[200px] flex-1 rounded-xl border border-momora-border bg-white px-4 py-2.5 text-sm text-momora-purple-text placeholder:text-momora-muted/75 focus:border-momora-purple focus:outline-none dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#ede7ef]"
              />

              <Button
                type="submit"
                size="sm"
                isLoading={isSending}
                disabled={
                  isRecording ||
                  isTranscribing ||
                  (!promptText.trim() && !selectedImage && !recordedAudioFile)
                }
                rightIcon={<Send className="h-4 w-4" />}
              >
                Send
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {/* Image Lightbox Modal */}
      <Modal
        isOpen={Boolean(lightboxUrl)}
        onClose={() => setLightboxUrl(null)}
        title="Image Attachment"
        size="lg"
      >
        {lightboxUrl && (
          <div className="flex justify-center">
            <img
              src={lightboxUrl}
              alt="Full view"
              decoding="async"
              className="max-h-[75vh] rounded-xl object-contain"
            />
          </div>
        )}
      </Modal>
    </div>
  )
}
