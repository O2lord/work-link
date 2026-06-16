import { NextRequest } from 'next/server'
import {
  getAuthProfile,
  ok,
  badRequest,
  forbidden,
  notFound,
  dbError,
} from '@/lib/api'

const ADMIN_STATUSES = ['submitted', 'reviewed', 'disputed']

/**
 * GET /api/logs/[id]
 *
 * Admin: any log.
 * Worker: only their own log.
 * Owner: only logs on their contract.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise <{ id: string }> }
) {
  const { id } = await params
  const result = await getAuthProfile()
  if (!('profile' in result)) return result
  const { profile, supabase } = result

  const { data, error } = await supabase
    .from('daily_logs')
    .select(
      `
      *,
      worker:profiles!daily_logs_worker_id_fkey(id, full_name),
      contract:contracts(
        id, hourly_rate,
        matches(owner_id, worker_id)
      )
    `
    )
    .eq('id', id)
    .single()

  if (error || !data) return notFound('Log not found')

  // Access control
  if (profile.role !== 'admin') {
    const match = data.contract?.matches as { owner_id: string; worker_id: string } | null
    const isWorker = data.worker_id === profile.id
    const isOwner = match?.owner_id === profile.id
    if (!isWorker && !isOwner) return forbidden()
  }

  return ok(data)
}

/**
 * PATCH /api/logs/[id]
 *
 * Admin: can update status to reviewed | disputed | submitted.
 * Worker: can update tasks_done / hours_worked on the same calendar day only.
 *
 * Body (admin):   { status: 'reviewed' | 'disputed' | 'submitted' }
 * Body (worker):  { tasks_done?: string, hours_worked?: number }
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise <{ id: string }> }
) {
  const { id } = await params
  const result = await getAuthProfile()
  if (!('profile' in result)) return result
  const { profile, supabase } = result

  // Fetch the log first
  const { data: log, error: fetchError } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !log) return notFound('Log not found')

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return badRequest('Invalid JSON body')
  }

  // ── Admin path ─────────────────────────────────────────────────────────────
  if (profile.role === 'admin') {
    const { status } = body

    if (!status || !ADMIN_STATUSES.includes(status as string)) {
      return badRequest(`status must be one of: ${ADMIN_STATUSES.join(', ')}`)
    }

    const { data, error } = await supabase
      .from('daily_logs')
      .update({ status })
      .eq('id', id)
      .select()
      .single()

    if (error) return dbError(error)
    return ok(data)
  }

  // ── Worker path ────────────────────────────────────────────────────────────
  if (profile.role === 'worker') {
    // Workers can only edit their own logs
    if (log.worker_id !== profile.id) return forbidden()

    // Workers can only edit logs submitted today
    const today = new Date().toISOString().split('T')[0]
    if (log.log_date !== today) {
      return badRequest('Logs can only be edited on the day they were submitted')
    }

    const { tasks_done, hours_worked } = body
    const updates: Record<string, unknown> = {}

    if (tasks_done !== undefined) {
      if (typeof tasks_done !== 'string' || tasks_done.trim().length === 0) {
        return badRequest('tasks_done must be a non-empty string')
      }
      updates.tasks_done = tasks_done.trim()
    }

    if (hours_worked !== undefined) {
      if (
        hours_worked !== null &&
        (typeof hours_worked !== 'number' || hours_worked <= 0 || hours_worked > 24)
      ) {
        return badRequest('hours_worked must be a number between 0 and 24')
      }
      updates.hours_worked = hours_worked
    }

    if (Object.keys(updates).length === 0) {
      return badRequest('Provide at least one field to update: tasks_done or hours_worked')
    }

    const { data, error } = await supabase
      .from('daily_logs')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) return dbError(error)
    return ok(data)
  }

  return forbidden()
}