import { NextRequest } from 'next/server'
import { requireAdmin, created, badRequest, dbError } from '@/lib/api'

const WORKER_SHARE = 0.30
const OWNER_SHARE = 0.40
const PLATFORM_FEE = 0.30

/**
 * POST /api/payments
 *
 * Admin only. Calculates and records a weekly payment disbursement
 * for a given contract. Reads all non-disputed logs for the current week,
 * computes gross earnings from hours × hourly_rate, applies the split,
 * and inserts a payment record.
 *
 * Body:
 *   contract_id    uuid    required
 *   payment_date   string  optional  ISO date (defaults to today)
 *   notes          string  optional  e.g. bank transfer reference
 *
 * Returns the created payment record including computed shares.
 */
export async function POST(request: NextRequest) {
  const result = await requireAdmin()
  if (!('profile' in result)) return result
  const { profile: admin, supabase } = result

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return badRequest('Invalid JSON body')
  }

  const { contract_id, payment_date, notes } = body

  if (!contract_id || typeof contract_id !== 'string') {
    return badRequest('contract_id is required')
  }

  const date = (payment_date as string) ?? new Date().toISOString().split('T')[0]

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return badRequest('payment_date must be in YYYY-MM-DD format')
  }

  // Fetch the contract and confirm it's active
  const { data: contract, error: contractError } = await supabase
    .from('contracts')
    .select('id, hourly_rate, status, match_id')
    .eq('id', contract_id)
    .single()

  if (contractError || !contract) return badRequest('Contract not found')
  if (contract.status !== 'active') return badRequest('Contract is not active')

  // Guard: don't allow duplicate payment for same contract on same date
  const { data: existingPayment } = await supabase
    .from('payments')
    .select('id')
    .eq('contract_id', contract_id)
    .eq('payment_date', date)
    .single()

  if (existingPayment) {
    return badRequest(`A payment for contract ${contract_id} on ${date} already exists`)
  }

  // Get start of the week containing payment_date (Monday)
  const payDate = new Date(date)
  const dayOfWeek = payDate.getDay() === 0 ? 7 : payDate.getDay() // treat Sunday as 7
  const weekStart = new Date(payDate)
  weekStart.setDate(payDate.getDate() - dayOfWeek + 1)
  const weekStartStr = weekStart.toISOString().split('T')[0]

  // Sum hours from non-disputed logs in the week
  const { data: logs, error: logsError } = await supabase
    .from('daily_logs')
    .select('hours_worked, status')
    .eq('contract_id', contract_id)
    .gte('log_date', weekStartStr)
    .lte('log_date', date)
    .neq('status', 'disputed')

  if (logsError) return dbError(logsError)

  const totalHours = (logs ?? []).reduce(
    (sum: number, l: { hours_worked: number | null }) => sum + (l.hours_worked ?? 0),
    0
  )

  if (totalHours === 0) {
    return badRequest('No hours logged for this period. Cannot disburse a zero-amount payment.')
  }

  const gross = parseFloat((totalHours * contract.hourly_rate).toFixed(2))
  const workerShare = parseFloat((gross * WORKER_SHARE).toFixed(2))
  const ownerShare = parseFloat((gross * OWNER_SHARE).toFixed(2))
  // Platform fee absorbs any rounding remainder
  const platformFee = parseFloat((gross - workerShare - ownerShare).toFixed(2))

  const { data: payment, error: insertError } = await supabase
    .from('payments')
    .insert({
      contract_id,
      payment_date: date,
      gross_amount: gross,
      worker_share: workerShare,
      owner_share: ownerShare,
      platform_fee: platformFee,
      status: 'completed',
      notes: (notes as string) ?? null,
      processed_by: admin.id,
    })
    .select()
    .single()

  if (insertError) return dbError(insertError)

  return created({
    payment,
    summary: {
      total_hours: totalHours,
      logs_counted: (logs ?? []).length,
      week_start: weekStartStr,
      week_end: date,
    },
  })
}