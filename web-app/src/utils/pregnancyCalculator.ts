import type { PatientDashboardData, PregnancyDetailsData } from '@/types'

export interface PregnancyMetrics {
  weeks: number
  days: number
  trimester: 1 | 2 | 3
  trimesterText: string
  remainingDays: number
  countdownText: string
  gestationalAgeText: string
  progress: number
  lmpFormatted: string
  eddFormatted: string
  lmpIso: string
  eddIso: string
}

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
}

const MS_PER_DAY = 1000 * 60 * 60 * 24

function makeValidLocalDate(year: number, monthIndex: number, day: number): Date | null {
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null
  const date = new Date(year, monthIndex, day, 0, 0, 0, 0)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== monthIndex ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

function atLocalMidnight(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
}

/**
 * Parses backend or user pregnancy dates ("d MMM yyyy", "dd MMM yyyy", "yyyy-MM-dd",
 * "dd/MM/yyyy", "dd-MM-yyyy", "d MMMM yyyy") strictly into local midnight, mirroring
 * Android's `PregnancyCalculator.parseDate`.
 */
export function parsePregnancyDate(raw: string | null | undefined): Date | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  // yyyy-MM-dd
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (isoMatch) {
    return makeValidLocalDate(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]))
  }

  // d MMM yyyy / dd MMM yyyy / d MMMM yyyy
  const monthTextMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/)
  if (monthTextMatch) {
    const monthIndex = MONTH_NAME_MAP[monthTextMatch[2].toLowerCase()]
    if (monthIndex !== undefined) {
      return makeValidLocalDate(Number(monthTextMatch[3]), monthIndex, Number(monthTextMatch[1]))
    }
  }

  // dd/MM/yyyy or dd-MM-yyyy
  const dmyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (dmyMatch) {
    return makeValidLocalDate(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]))
  }

  return null
}

/**
 * Formats a Date into Android's `dd MMM yyyy` English format (e.g., "09 May 2026").
 */
export function formatPregnancyDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0')
  const month = MONTHS_SHORT[date.getMonth()]
  const year = date.getFullYear()
  return `${day} ${month} ${year}`
}

export function formatIsoDate(date: Date): string {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

export function addDaysToDate(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 0, 0, 0, 0)
}

export function calculateEddFromLmp(lmp: Date): Date {
  return addDaysToDate(lmp, 280)
}

export function calculateLmpFromEdd(edd: Date): Date {
  return addDaysToDate(edd, -280)
}

export function determineTrimester(weeks: number): 1 | 2 | 3 {
  if (weeks <= 13) return 1
  if (weeks <= 27) return 2
  return 3
}

export function determineTrimesterText(trimester: 1 | 2 | 3): string {
  switch (trimester) {
    case 1:
      return 'FIRST TRIMESTER'
    case 3:
      return 'THIRD TRIMESTER'
    default:
      return 'SECOND TRIMESTER'
  }
}

/**
 * Mirrors Android's `PregnancyCalculator.calculateMetrics` using local calendar day difference.
 */
export function calculatePregnancyMetrics(
  lmpStr: string | null | undefined,
  eddStr: string | null | undefined,
  targetDate: Date = new Date(),
): PregnancyMetrics {
  const targetMidnight = atLocalMidnight(targetDate)
  let lmpDate = parsePregnancyDate(lmpStr)
  let eddDate = parsePregnancyDate(eddStr)

  if (!lmpDate && eddDate) {
    lmpDate = calculateLmpFromEdd(eddDate)
  } else if (!eddDate && lmpDate) {
    eddDate = calculateEddFromLmp(lmpDate)
  } else if (!lmpDate && !eddDate) {
    lmpDate = addDaysToDate(targetMidnight, -171)
    eddDate = calculateEddFromLmp(lmpDate)
  }

  const nonNullLmp = lmpDate!
  const nonNullEdd = eddDate!

  const elapsedDays = Math.round((targetMidnight.getTime() - nonNullLmp.getTime()) / MS_PER_DAY)
  const clampedDays = Math.min(294, Math.max(0, elapsedDays))
  const weeks = Math.floor(clampedDays / 7)
  const days = clampedDays % 7

  const remainingDays = Math.max(
    0,
    Math.round((nonNullEdd.getTime() - targetMidnight.getTime()) / MS_PER_DAY),
  )
  const remWeeks = Math.floor(remainingDays / 7)
  const remDays = remainingDays % 7

  const trimester = determineTrimester(weeks)
  const trimesterText = determineTrimesterText(trimester)
  const countdownText = `${remWeeks} weeks, ${remDays} days until your estimated due date.`
  const gestationalAgeText = `${weeks} weeks, ${days} days`
  const progress = Math.min(1, Math.max(0, weeks / 40))

  return {
    weeks,
    days,
    trimester,
    trimesterText,
    remainingDays,
    countdownText,
    gestationalAgeText,
    progress,
    lmpFormatted: formatPregnancyDate(nonNullLmp),
    eddFormatted: formatPregnancyDate(nonNullEdd),
    lmpIso: formatIsoDate(nonNullLmp),
    eddIso: formatIsoDate(nonNullEdd),
  }
}

export function extractDateFromDueDateText(text: string | null | undefined): string | null {
  if (!text) return null
  const match = text.match(/\b(\d{1,2}\s+[A-Za-z]{3,}\s+\d{4})\b/)
  return match?.[1] ?? null
}

/**
 * Mirrors Android `PregnancyDataHolder.updatePregnancyData` + `PregnancyCalculator.computeFromDashboardData`.
 */
export function syncPregnancyDetailsWithAndroid(
  data: PregnancyDetailsData,
  targetDate: Date = new Date(),
): { details: PregnancyDetailsData; metrics: PregnancyMetrics } {
  const lmp = data.lastMenstrualPeriod?.trim() || '09 May 2026'
  const edd = data.estimatedDueDate?.trim() || '13 Feb 2027'
  const metrics = calculatePregnancyMetrics(lmp, edd, targetDate)

  return {
    metrics,
    details: {
      ...data,
      trimesterText: metrics.trimesterText,
      gestationalAgeText: metrics.gestationalAgeText,
      countdownText: metrics.countdownText,
      estimatedDueDate: metrics.eddFormatted,
      lastMenstrualPeriod: metrics.lmpFormatted,
    },
  }
}

export function computeMetricsFromDashboard(
  dashboardData: PatientDashboardData,
  targetDate: Date = new Date(),
): PregnancyMetrics | null {
  const extractedDueDate = extractDateFromDueDateText(dashboardData.dueDateText)
  if (!extractedDueDate) return null
  return calculatePregnancyMetrics('', extractedDueDate, targetDate)
}
