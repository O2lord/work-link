import { PAYMENT_SPLITS } from './constants'

// ─── Class name merging ───────────────────────────────────────────────────────

/** Joins class strings, filtering out falsy values */
export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ')
}

// ─── Currency formatting ──────────────────────────────────────────────────────

/**
 * Format a number as a USD currency string.
 * formatCurrency(1234.5) → "$1,234.50"
 */
export function formatCurrency(
  amount: number,
  currency = 'USD',
  locale = 'en-US'
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

// ─── Date formatting ──────────────────────────────────────────────────────────

/**
 * Format an ISO date string for display.
 * formatDate('2024-03-13') → "Mar 13, 2024"
 */
export function formatDate(
  dateStr: string,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }
): string {
  return new Date(dateStr).toLocaleDateString('en-US', options)
}

/**
 * Format an ISO datetime string with time included.
 * formatDateTime('2024-03-13T14:30:00') → "Mar 13, 2024, 2:30 PM"
 */
export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Returns today's date as an ISO string (YYYY-MM-DD).
 */
export function todayISO(): string {
  return new Date().toISOString().split('T')[0]
}

/**
 * Returns the ISO date string for the Monday of the current week.
 */
export function currentWeekStart(): string {
  const today = new Date()
  const day = today.getDay() === 0 ? 7 : today.getDay() // Sunday → 7
  const monday = new Date(today)
  monday.setDate(today.getDate() - day + 1)
  return monday.toISOString().split('T')[0]
}

/**
 * Returns the ISO date string for the Monday of the week containing `dateStr`.
 */
export function weekStartFor(dateStr: string): string {
  const date = new Date(dateStr)
  const day = date.getDay() === 0 ? 7 : date.getDay()
  const monday = new Date(date)
  monday.setDate(date.getDate() - day + 1)
  return monday.toISOString().split('T')[0]
}

/**
 * Returns true if today is Wednesday.
 */
export function isPaymentDay(): boolean {
  return new Date().getDay() === 3
}

/**
 * Returns the number of days until next Wednesday.
 * Returns 0 if today is Wednesday.
 */
export function daysUntilPayment(): number {
  const day = new Date().getDay() // 0=Sun … 6=Sat
  const wed = 3
  return day <= wed ? wed - day : 7 - day + wed
}

/**
 * Format a weekday label.
 * formatWeekday('2024-03-13') → "Wednesday"
 */
export function formatWeekday(dateStr: string, format: 'long' | 'short' = 'long'): string {
  return new Date(dateStr).toLocaleDateString('en-US', { weekday: format })
}

// ─── Payment calculations ─────────────────────────────────────────────────────

export interface PaymentBreakdown {
  gross: number
  workerShare: number
  ownerShare: number
  platformFee: number
}

/**
 * Compute the payment split from total hours and hourly rate.
 * Rounding: worker and owner are floored to 2dp; platform absorbs the remainder.
 */
export function calculatePayment(
  totalHours: number,
  hourlyRate: number
): PaymentBreakdown {
  const gross = parseFloat((totalHours * hourlyRate).toFixed(2))
  const workerShare = parseFloat((gross * PAYMENT_SPLITS.worker).toFixed(2))
  const ownerShare = parseFloat((gross * PAYMENT_SPLITS.owner).toFixed(2))
  const platformFee = parseFloat((gross - workerShare - ownerShare).toFixed(2))

  return { gross, workerShare, ownerShare, platformFee }
}

/**
 * Returns the estimated weekly gross given rate and hours.
 */
export function estimatedWeeklyGross(hourlyRate: number, weeklyHours = 40): number {
  return parseFloat((hourlyRate * weeklyHours).toFixed(2))
}

// ─── String helpers ───────────────────────────────────────────────────────────

/**
 * Capitalise the first letter of each word.
 * titleCase('hello world') → "Hello World"
 */
export function titleCase(str: string): string {
  return str
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
}

/**
 * Replace underscores with spaces and title-case.
 * humanize('under_review') → "Under Review"
 */
export function humanize(str: string): string {
  return titleCase(str.replace(/_/g, ' '))
}

/**
 * Truncate a string to `maxLength` characters, appending "…" if truncated.
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str
  return str.slice(0, maxLength - 1) + '…'
}

/**
 * Returns the user's initials from their full name (up to 2 letters).
 * initials('John Doe') → "JD"
 */
export function initials(fullName: string): string {
  return fullName
    .split(' ')
    .slice(0, 2)
    .map((n) => n.charAt(0).toUpperCase())
    .join('')
}

// ─── Validation ───────────────────────────────────────────────────────────────

/** Returns true if the string is a valid ISO date (YYYY-MM-DD) */
export function isValidDate(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr) && !isNaN(new Date(dateStr).getTime())
}

/** Returns true if the value is a positive number */
export function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && isFinite(value) && value > 0
}