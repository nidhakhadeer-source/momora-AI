import { useCallback, useEffect, useState } from 'react'
import {
  Apple,
  ChefHat,
  Clock,
  Droplets,
  Flame,
  Lightbulb,
  ShieldCheck,
  Utensils,
} from 'lucide-react'
import {
  Badge,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorBanner,
  Modal,
  PageHeader,
  Tabs,
} from '@/components'
import { patientService } from '@/services'
import type { NutritionMealItem, NutritionPlanData, NutritionPriority } from '@/types'
import { getErrorMessage, sanitizeDisplayText, syncPregnancyDetailsWithAndroid } from '@/utils'

function getPriorityIcon(iconType: string) {
  switch (iconType) {
    case 'HYDRATION':
      return Droplets
    case 'CALCIUM':
      return ShieldCheck
    case 'IRON':
    default:
      return Flame
  }
}

export function NutritionPlanPage() {
  const [trimester, setTrimester] = useState<1 | 2 | 3>(2)
  const [data, setData] = useState<NutritionPlanData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSwitching, setIsSwitching] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [selectedMeal, setSelectedMeal] = useState<NutritionMealItem | null>(null)
  const [selectedPriority, setSelectedPriority] = useState<NutritionPriority | null>(null)

  const loadTrimester = useCallback(async (nextTrimester: 1 | 2 | 3) => {
    setTrimester(nextTrimester)
    setIsSwitching(true)
    setErrorMessage(null)

    try {
      const response = await patientService.getNutritionPlan(nextTrimester)
      if (response.success && response.data) {
        setData(response.data)
      } else {
        throw new Error(response.message || 'Unable to load nutrition guidance.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch nutrition plan.'))
    } finally {
      setIsSwitching(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    patientService
      .getPregnancyDetails()
      .catch(() => null)
      .then((pregRes) => {
        const initialTrimester: 1 | 2 | 3 =
          pregRes && pregRes.success && pregRes.data
            ? syncPregnancyDetailsWithAndroid(pregRes.data).metrics.trimester
            : 2
        if (active) setTrimester(initialTrimester)
        return patientService.getNutritionPlan(initialTrimester)
      })
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setData(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load nutrition guidance.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch nutrition plan.'))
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Maternal Nutrition"
        title="Nutrition Plan"
        subtitle="Trimester-specific nutrient priorities, hydration tips, and pregnancy-safe meal ideas."
        actions={
          <Tabs
            tabs={[
              { id: '1', label: '1st Trimester' },
              { id: '2', label: '2nd Trimester' },
              { id: '3', label: '3rd Trimester' },
            ]}
            activeId={String(trimester)}
            onChange={(id) => void loadTrimester(Number(id) as 1 | 2 | 3)}
          />
        }
      />

      {errorMessage && (
        <ErrorBanner message={errorMessage} onRetry={() => void loadTrimester(trimester)} />
      )}

      {/* Featured Meal Banner */}
      <Card className="border-[#eadce8] bg-gradient-to-br from-[#fdf8fb] via-white to-[#f4fbf7] dark:border-[#3b2f45] dark:from-[#231b29] dark:via-[#1e1a24] dark:to-[#1b2822]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="mint">{data?.featuredMealCategory || 'FEATURED MEAL'}</Badge>
              {isSwitching && <Badge tone="neutral">Updating...</Badge>}
            </div>
            <h2 className="text-xl font-bold text-momora-purple-text sm:text-2xl dark:text-[#ede7ef]">
              {sanitizeDisplayText(data?.featuredMealTitle, 'Pregnancy Meal Inspiration')}
            </h2>
            <p className="text-sm text-momora-muted dark:text-[#b4a7be]">
              {sanitizeDisplayText(data?.trimesterTitle)} ·{' '}
              {sanitizeDisplayText(data?.featuredMealDetails)}
            </p>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#e3f5eb] text-[#2e6f4e] dark:bg-[#193026] dark:text-[#8fd4ae]">
            <Apple className="h-6 w-6" />
          </div>
        </div>
      </Card>

      {/* Nutritional Priorities */}
      <Card>
        <CardHeader
          title="Key Nutrient Priorities"
          subtitle="Click any priority card for recommended whole foods and tips"
        />
        <div className="grid gap-4 md:grid-cols-3">
          {(data?.priorities ?? []).map((priority) => {
            const Icon = getPriorityIcon(priority.iconType)
            return (
              <button
                key={priority.id}
                type="button"
                onClick={() => setSelectedPriority(priority)}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-momora-border-subtle bg-white p-4 text-left transition hover:border-momora-purple/40 hover:shadow-sm dark:border-[#342a3d] dark:bg-[#221c29]"
              >
                <div className="space-y-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#31233e] dark:text-[#d4b3dc]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                    {sanitizeDisplayText(priority.title)}
                  </h3>
                  <p className="text-xs leading-relaxed text-momora-muted dark:text-[#b4a7be]">
                    {sanitizeDisplayText(priority.subtitle)}
                  </p>
                </div>
                <span className="text-xs font-semibold text-momora-purple dark:text-[#d4b3dc]">
                  View {priority.foods.length} recommended foods
                </span>
              </button>
            )
          })}
        </div>
      </Card>

      {/* Trimester Meal Recipes */}
      <Card>
        <CardHeader
          title="Daily Meal Inspirations"
          subtitle="Click any meal card to view full ingredients and preparation steps"
        />
        <div className="grid gap-4 md:grid-cols-2">
          {(data?.meals ?? []).map((meal) => (
            <button
              key={`${meal.type}-${meal.title}`}
              type="button"
              onClick={() => setSelectedMeal(meal)}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-momora-border-subtle bg-white p-5 text-left transition hover:border-momora-purple/40 hover:shadow-sm dark:border-[#342a3d] dark:bg-[#221c29]"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="purple">{meal.type.toUpperCase()}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-momora-muted dark:text-[#b4a7be]">
                    <Clock className="h-3.5 w-3.5" />
                    {meal.preparationMinutes} min
                  </span>
                </div>
                <h3 className="text-base font-bold text-momora-purple-text dark:text-[#ede7ef]">
                  {sanitizeDisplayText(meal.title)}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {meal.tags.map((tag) => (
                    <Badge key={tag} tone="neutral">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-momora-purple dark:text-[#d4b3dc]">
                <ChefHat className="h-3.5 w-3.5" />
                View ingredients &amp; recipe
              </span>
            </button>
          ))}
        </div>
      </Card>

      {/* Meal Recipe Modal */}
      <Modal
        isOpen={Boolean(selectedMeal)}
        onClose={() => setSelectedMeal(null)}
        title={sanitizeDisplayText(selectedMeal?.title, 'Meal Recipe')}
        subtitle={
          selectedMeal
            ? `${selectedMeal.type.toUpperCase()} · ${selectedMeal.preparationMinutes} min prep`
            : undefined
        }
      >
        {selectedMeal && (
          <div className="space-y-4">
            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-momora-muted uppercase dark:text-[#9c8ea7]">
                <Utensils className="h-3.5 w-3.5" />
                Ingredients
              </h4>
              <ul className="list-disc space-y-1 pl-5 text-sm text-momora-purple-text dark:text-[#ede7ef]">
                {selectedMeal.ingredients.map((ing) => (
                  <li key={ing}>{ing}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold tracking-wider text-momora-muted uppercase dark:text-[#9c8ea7]">
                Preparation Steps
              </h4>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-momora-purple-text dark:text-[#ede7ef]">
                {selectedMeal.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Modal>

      {/* Priority Modal */}
      <Modal
        isOpen={Boolean(selectedPriority)}
        onClose={() => setSelectedPriority(null)}
        title={sanitizeDisplayText(selectedPriority?.title, 'Nutrient Priority')}
        subtitle={sanitizeDisplayText(selectedPriority?.subtitle)}
      >
        {selectedPriority && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-momora-purple-text dark:text-[#ede7ef]">
              {sanitizeDisplayText(selectedPriority.detail)}
            </p>
            <div>
              <h4 className="mb-2 text-xs font-bold tracking-wider text-momora-muted uppercase dark:text-[#9c8ea7]">
                Recommended Whole Foods
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedPriority.foods.map((food) => (
                  <Badge key={food} tone="mint">
                    {food}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-[#d6ebdf] bg-[#f4fbf7] p-3.5 text-xs text-[#24573e] dark:border-[#244333] dark:bg-[#192821] dark:text-[#8fd4ae]">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{sanitizeDisplayText(selectedPriority.tip)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
