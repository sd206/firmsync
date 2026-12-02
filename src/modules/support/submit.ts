import 'server-only'
import { isValidEmail } from '@/lib/email/addresses'
import { createSender, type SendEmail } from '@/lib/email/send'
import type { FormResult } from '@/lib/form'
import { fail, ok, type Result } from '@/lib/result'
import { checkSupportInput, supportAddresses, supportBody, supportSubject, type SupportContext } from './context'

type Env = Record<string, string | undefined>

export const NOT_SET_UP = "The support form isn't set up yet."

export type CreateInput = { subject: string; message: string; fromPath: string | null; userAgent: string | null }

export type SubmitDeps = {
  env: Env
  send?: SendEmail
  now?: () => Date
  create: (input: CreateInput) => Promise<Result<string>>
  finish: (id: string, sent: boolean) => Promise<Result<void>>
}

export type SubmitInput = { ctx: SupportContext; subject: string; message: string }

/**
 * Store the request (support_request_create checks membership and limits), email it to the
 * support mailbox, then record whether the email went. A failed email still counts as received:
 * the request is stored and the owner can find it in the database.
 */
export async function submitSupportRequest(deps: SubmitDeps, input: SubmitInput): Promise<FormResult<{ emailed: boolean }>> {
  const addresses = supportAddresses(deps.env)
  const sender = addresses ? (deps.send ?? createSender(deps.env)) : null
  if (!addresses || !sender) return fail(NOT_SET_UP)

  const checked = checkSupportInput(input)
  if (!checked.ok) return checked
  const { subject, message } = checked.data
  const { ctx } = input

  const created = await deps.create({ subject, message, fromPath: ctx.fromPath, userAgent: ctx.userAgent })
  if (!created.ok) return created
  const id = created.data
  const now = deps.now?.() ?? new Date()

  let sent = true
  try {
    await sender({
      from: addresses.from,
      to: [addresses.to],
      replyTo: isValidEmail(ctx.email) ? ctx.email : undefined,
      subject: supportSubject(subject, ctx.firmName, deps.env.NEXT_PUBLIC_APP_ENV),
      text: supportBody(ctx, message, id, now),
      idempotencyKey: id,
    })
  } catch (e) {
    console.error('support email failed', e)
    sent = false
  }

  const finished = await deps.finish(id, sent)
  if (!finished.ok) console.error('support request finish failed', finished.error)
  return ok({ emailed: sent })
}
