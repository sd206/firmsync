import type { SupabaseClient } from '@supabase/supabase-js'
import { mapDbError } from '@/lib/db-errors'
import { fail, ok, type Result } from '@/lib/result'
import type { CreateInput } from './submit'

/** Stores a request as the signed-in user; the database checks membership, lengths and limits. */
export async function createSupportRequest(db: SupabaseClient, firmId: string, input: CreateInput): Promise<Result<string>> {
  const { data, error } = await db.rpc('support_request_create', {
    p_firm: firmId,
    p_subject: input.subject,
    p_message: input.message,
    p_from_path: input.fromPath,
    p_user_agent: input.userAgent,
  })
  if (error || typeof data !== 'string') return fail(mapDbError(error))
  return ok(data)
}

/** Records whether the email to the support mailbox went. */
export async function finishSupportRequest(db: SupabaseClient, id: string, sent: boolean): Promise<Result<void>> {
  const { error } = await db.rpc('support_request_finish', { p_id: id, p_sent: sent })
  if (error) return fail(mapDbError(error))
  return ok(undefined)
}
