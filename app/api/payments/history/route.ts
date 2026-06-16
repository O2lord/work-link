import { NextRequest } from 'next/server'
import { getAuthProfile, ok, forbidden, dbError, getPagination } from '@/lib/api'

/**
 * GET /api/payments/history
 *
 * Returns payment history scoped to the caller's role.
 *
 * Admin: all payments across all contracts, with joined contract + match info.
 * Owner: payments for their active contract (shows their share).
 * Worker: payments for their active contract (shows their share).
 *
 * Query params:
 *   contract_id   filter by contract (admin only)
 *   status        filter by payment status
 *   from_date     ISO date — earliest payment_date inclusive
 *   to_date       ISO date — latest payment_date inclusive
 *   page, limit
 */
export async function GET(request: NextRequest) {
  const result = await getAuthProfile()
  if (!('profile' in result)) return result
  const { profile, supabase } = result

  const { searchParams } = new URL(request.url)
  const contractId = searchParams.get('contract_id')
  const status = searchParams.get('status')
  const fromDate = searchParams.get('from_date')
  const toDate = searchParams.get('to_date')
  const { from, to } = getPagination(searchParams)

  // ── Admin ─────────────────────────────────────────────────────────────────
  if (profile.role === 'admin') {
    let query = supabase
      .from('payments')
      .select(
        `
        *,
        contract:contracts(
          id, hourly_rate,
          matches(
            owner:profiles!matches_owner_id_fkey(id, full_name),
            worker:profiles!matches_worker_id_fkey(id, full_name)
          )
        ),
        processor:profiles!payments_processed_by_fkey(id, full_name)
      `,
        { count: 'exact' }
      )
      .order('payment_date', { ascending: false })
      .range(from, to)

    if (contractId) query = query.eq('contract_id', contractId)
    if (status) query = query.eq('status', status)
    if (fromDate) query = query.gte('payment_date', fromDate)
    if (toDate) query = query.lte('payment_date', toDate)

    const { data, error, count } = await query
    if (error) return dbError(error)

    // Aggregate totals for the admin view
    const totals = (data ?? []).reduce(
      (acc, p) => ({
        gross: acc.gross + p.gross_amount,
        worker: acc.worker + p.worker_share,
        owner: acc.owner + p.owner_share,
        platform: acc.platform + p.platform_fee,
      }),
      { gross: 0, worker: 0, owner: 0, platform: 0 }
    )

    return ok({ data, count, from, to, totals })
  }

  // ── Owner / Worker ────────────────────────────────────────────────────────
  if (profile.role === 'owner' || profile.role === 'worker') {
    const matchColumn = profile.role === 'owner' ? 'owner_id' : 'worker_id'

    // Find their active (or most recent) contract
    const { data: match } = await supabase
      .from('matches')
      .select('id, contracts(id)')
      .eq(matchColumn, profile.id)
      .order('matched_on', { ascending: false })
      .limit(1)
      .single()

    const contract = match?.contracts
    const cid = Array.isArray(contract)
      ? contract[0]?.id
      : (contract as { id: string } | null | undefined)?.id

    if (!cid) return ok({ data: [], count: 0, totals: { gross: 0, share: 0 } })

    let query = supabase
      .from('payments')
      .select('*', { count: 'exact' })
      .eq('contract_id', cid)
      .order('payment_date', { ascending: false })
      .range(from, to)

    if (status) query = query.eq('status', status)
    if (fromDate) query = query.gte('payment_date', fromDate)
    if (toDate) query = query.lte('payment_date', toDate)

    const { data, error, count } = await query
    if (error) return dbError(error)

    const shareKey = profile.role === 'owner' ? 'owner_share' : 'worker_share'
    const totalShare = (data ?? []).reduce(
      (sum, p) => sum + (p[shareKey] as number),
      0
    )
    const totalGross = (data ?? []).reduce((sum, p) => sum + p.gross_amount, 0)

    return ok({
      data,
      count,
      from,
      to,
      totals: {
        gross: parseFloat(totalGross.toFixed(2)),
        share: parseFloat(totalShare.toFixed(2)),
      },
    })
  }

  return forbidden()
}