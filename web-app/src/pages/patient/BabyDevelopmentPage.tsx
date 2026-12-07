import { useCallback, useEffect, useState } from 'react'
import {
  Baby,
  ChevronLeft,
  ChevronRight,
  Ear,
  Lightbulb,
  Move,
  Ruler,
  Scale,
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
} from '@/components'
import { patientService } from '@/services'
import type { BabyDevelopmentData, BabyDevelopmentHighlight } from '@/types'
import { cn, getErrorMessage, sanitizeDisplayText, syncPregnancyDetailsWithAndroid } from '@/utils'

export function BabyDevelopmentPage() {
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null)
  const [data, setData] = useState<BabyDevelopmentData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isFetchingWeek, setIsFetchingWeek] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [activeHighlight, setActiveHighlight] = useState<BabyDevelopmentHighlight | null>(null)

  const loadWeek = useCallback(async (week: number, background = true) => {
    if (background) setIsFetchingWeek(true)
    else setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await patientService.getBabyDevelopment(week)
      if (response.success && response.data) {
        setData(response.data)
        setSelectedWeek(response.data.currentWeek)
      } else {
        throw new Error(response.message || 'Unable to load weekly development guide.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to load baby development milestones.'))
    } finally {
      setIsLoading(false)
      setIsFetchingWeek(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    patientService
      .getPregnancyDetails()
      .catch(() => null)
      .then((pregRes) => {
        const initialWeek =
          pregRes && pregRes.success && pregRes.data
            ? Math.min(40, Math.max(1, syncPregnancyDetailsWithAndroid(pregRes.data).metrics.weeks))
            : 24
        return patientService.getBabyDevelopment(initialWeek)
      })
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setData(response.data)
          setSelectedWeek(response.data.currentWeek)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load weekly development guide.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to load baby development milestones.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const week = selectedWeek ?? data?.currentWeek ?? 24
  const trimester = week <= 13 ? 1 : week <= 27 ? 2 : 3

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Education · Trimester ${trimester}`}
        title="Baby Development"
        subtitle="Explore week-by-week fetal size, weight estimates, sensory growth, and maternal tips."
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={week <= 1 || isFetchingWeek}
              leftIcon={<ChevronLeft className="h-4 w-4" />}
              onClick={() => void loadWeek(Math.max(1, week - 1), true)}
            >
              Prev
            </Button>
            <Badge tone="purple">Week {week} / 40</Badge>
            <Button
              size="sm"
              variant="secondary"
              disabled={week >= 40 || isFetchingWeek}
              rightIcon={<ChevronRight className="h-4 w-4" />}
              onClick={() => void loadWeek(Math.min(40, week + 1), true)}
            >
              Next
            </Button>
          </div>
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void loadWeek(week, true)} />
      )}

      {/* Week Selector Strip */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-momora-muted dark:text-[#b4a7be]">
              Jump to week:
            </span>
            <select
              aria-label="Select gestational week"
              value={week}
              disabled={isFetchingWeek}
              onChange={(e) => void loadWeek(Number(e.target.value), true)}
              className="rounded-xl border border-momora-border bg-white px-3 py-1.5 text-xs font-semibold text-momora-purple-text focus:outline-none dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#ede7ef]"
            >
              {Array.from({ length: 40 }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>
                  Week {w}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[8, 12, 16, 20, 24, 28, 32, 36, 40].map((milestoneWeek) => (
              <button
                key={milestoneWeek}
                type="button"
                disabled={isFetchingWeek}
                onClick={() => void loadWeek(milestoneWeek, true)}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-xs font-semibold transition',
                  week === milestoneWeek
                    ? 'border-momora-purple bg-momora-purple text-white dark:border-[#d4b3dc] dark:bg-[#d4b3dc] dark:text-[#1f1a24]'
                    : 'border-momora-border-subtle bg-white text-momora-muted hover:text-momora-purple-text dark:border-[#3d3245] dark:bg-[#241e2c] dark:text-[#b4a7be]',
                )}
              >
                W{milestoneWeek}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Hero Size & Weight Summary */}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="border-[#eadce8] bg-gradient-to-br from-[#fdf8fb] via-white to-[#f6eff9] dark:border-[#3b2f45] dark:from-[#231b29] dark:via-[#1e1a24] dark:to-[#271e2f]">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-momora-lavender-bg text-momora-purple dark:bg-[#3b2745] dark:text-[#d4b3dc]">
              <Baby className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <Badge tone="rose">Week {data?.currentWeek ?? week}</Badge>
              <h2 className="text-xl font-bold text-momora-purple-text sm:text-2xl dark:text-[#ede7ef]">
                {sanitizeDisplayText(data?.weekSubtitle, `Week ${week} Milestones`)}
              </h2>
              <p className="text-xs leading-relaxed text-momora-muted dark:text-[#b4a7be]">
                Measurements represent clinical reference ranges; your obstetrician evaluates growth individually during routine scans.
              </p>
            </div>
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Card className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-momora-muted uppercase dark:text-[#9c8ea7]">
                Estimated Length
              </p>
              <p className="mt-1 text-2xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {data?.lengthCmText || '--'}
              </p>
              <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                {sanitizeDisplayText(data?.lengthSubText)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
              <Ruler className="h-5 w-5" />
            </div>
          </Card>

          <Card className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-momora-muted uppercase dark:text-[#9c8ea7]">
                Estimated Weight
              </p>
              <p className="mt-1 text-2xl font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {data?.weightGramText || '--'}
              </p>
              <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                {sanitizeDisplayText(data?.weightSubText)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fdf0f4] text-momora-rose dark:bg-[#35202d] dark:text-[#e5a8c2]">
              <Scale className="h-5 w-5" />
            </div>
          </Card>
        </div>
      </div>

      {/* Key Highlights */}
      <Card>
        <CardHeader
          title="Weekly Developmental Highlights"
          subtitle="Click any milestone card to read detailed guidance and tips"
        />
        {(data?.highlights.length ?? 0) === 0 ? (
          <EmptyState
            icon={<Baby className="h-5 w-5" />}
            title="No highlights found"
            description="Select another gestational week above to view milestones."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(data?.highlights ?? []).map((item) => {
              const Icon = item.iconType === 'SOUND' ? Ear : Move
              return (
                <button
                  key={`${week}-${item.id}-${item.title}`}
                  type="button"
                  onClick={() => setActiveHighlight(item)}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-momora-border-subtle bg-white p-5 text-left transition hover:border-momora-purple/40 hover:shadow-sm dark:border-[#342a3d] dark:bg-[#221c29]"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                        {sanitizeDisplayText(item.title)}
                      </h3>
                      <p className="text-xs leading-relaxed text-momora-muted dark:text-[#b4a7be]">
                        {sanitizeDisplayText(item.subtitle)}
                      </p>
                    </div>
                  </div>
                  {item.detail && (
                    <p className="line-clamp-3 text-xs leading-relaxed text-momora-subtitle dark:text-[#c7bccd]">
                      {sanitizeDisplayText(item.detail)}
                    </p>
                  )}
                  <span className="text-xs font-semibold text-momora-purple dark:text-[#d4b3dc]">
                    Read full milestone &amp; tip
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(activeHighlight)}
        onClose={() => setActiveHighlight(null)}
        title={sanitizeDisplayText(activeHighlight?.title, 'Milestone Details')}
        subtitle={`Week ${week} Fetal Growth Highlight`}
      >
        {activeHighlight && (
          <div className="space-y-4">
            <p className="text-sm font-medium text-momora-subtitle dark:text-[#c7bccd]">
              {sanitizeDisplayText(activeHighlight.subtitle)}
            </p>
            {activeHighlight.detail && (
              <p className="text-sm leading-relaxed text-momora-purple-text dark:text-[#ede7ef]">
                {sanitizeDisplayText(activeHighlight.detail)}
              </p>
            )}
            {activeHighlight.tip && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#d6ebdf] bg-[#f4fbf7] p-3.5 text-xs text-[#24573e] dark:border-[#244333] dark:bg-[#192821] dark:text-[#8fd4ae]">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{sanitizeDisplayText(activeHighlight.tip)}</span>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
