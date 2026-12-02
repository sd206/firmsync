import 'server-only'
import { testPrefixed } from '@/lib/app-env'
import { addressOf, isValidEmail, singleLine } from '@/lib/email/addresses'
import { emailConfig } from '@/lib/email/send'
import type { FirmRole } from '@/lib/db-types'
import { CHECK_FIELDS, type FieldErrors, type FormResult } from '@/lib/form'
import { MAX_FROM_PATH, MAX_MESSAGE, MAX_SUBJECT, MAX_USER_AGENT } from './limits'

type Env = Record<string, string | undefined>

/** What is sent with every request besides the user's own words. */
export type SupportContext = {
  firmId: string
  firmName: string
  email: string
  role: FirmRole
  fromPath: string | null
  userAgent: string | null
}

// Mirrors support_requests_from_path_chk: path characters only, so no query, scheme, host or backslash.
const FROM_PATH_RE = /^\/f\/[A-Za-z0-9/_.~%-]*$/

/** The page the user came from, if it is a path inside a firm in this app; null otherwise. */
export function safeFromPath(raw: string | null | undefined): string | null {
  if (!raw || raw.length > MAX_FROM_PATH) return null
  return FROM_PATH_RE.test(raw) && !raw.includes('//') ? raw : null
}

/** The browser's User-Agent header as one line of up to 500 characters; null when absent. */
export function cleanUserAgent(raw: string | null | undefined): string | null {
  const v = singleLine(raw ?? '').slice(0, MAX_USER_AGENT).trim()
  return v || null
}

/** The help centre link (NEXT_PUBLIC_HELP_URL), or null to hide the menu item. */
export function helpCentreUrl(raw: string | undefined): string | null {
  const v = raw?.trim()
  if (!v) return null
  try {
    const u = new URL(v)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

/** Where support requests go and who they are from; null when the form isn't set up. */
export function supportAddresses(env: Env): { to: string; from: string } | null {
  const to = env.SUPPORT_EMAIL?.trim().toLowerCase() ?? ''
  const from = env.NOTIFY_FROM?.trim() ?? ''
  if (!isValidEmail(to) || !addressOf(from) || !emailConfig(env).ok) return null
  return { to, from }
}

/** SUPPORT_EMAIL, a from address (NOTIFY_FROM) and a mail transport are all set. */
export function supportReady(env: Env): boolean {
  return supportAddresses(env) !== null
}

export function roleLabel(role: FirmRole): string {
  return role.charAt(0).toUpperCase() + role.slice(1)
}

export function checkSupportInput(input: { subject: string; message: string }): FormResult<{ subject: string; message: string }> {
  const subject = singleLine(input.subject)
  const message = input.message.replace(/\r\n?/g, '\n').trim()
  const errors: FieldErrors = {}
  if (!subject) errors.subject = 'Enter a subject.'
  else if (subject.length > MAX_SUBJECT) errors.subject = `Keep the subject to ${MAX_SUBJECT} characters or fewer.`
  if (!message) errors.message = 'Enter a message.'
  else if (message.length > MAX_MESSAGE) errors.message = 'Keep the message to 5,000 characters or fewer.'
  if (Object.keys(errors).length > 0) return { ok: false, error: CHECK_FIELDS, fieldErrors: errors }
  return { ok: true, data: { subject, message } }
}

/** `Support: <subject> — <firm>`, with "[TEST] " on the Test site. */
export function supportSubject(subject: string, firmName: string, appEnv: string | undefined): string {
  return testPrefixed(`Support: ${singleLine(subject)} — ${singleLine(firmName)}`, appEnv)
}

const NOT_GIVEN = 'Not given'

/** The "We'll include:" list on the form. */
export function includedDetails(ctx: SupportContext): [string, string][] {
  return [
    ['Firm', `${ctx.firmName} (${ctx.firmId})`],
    ['Your email', ctx.email],
    ['Your role', roleLabel(ctx.role)],
    ['Page you came from', ctx.fromPath ?? NOT_GIVEN],
    ['Browser', ctx.userAgent ?? NOT_GIVEN],
    ['Time', 'When you send it'],
  ]
}

const utc = (d: Date): string => `${d.toISOString().slice(0, 19).replace('T', ' ')} UTC`

/** Plain-text email to the support mailbox: the message, then the details. */
export function supportBody(ctx: SupportContext, message: string, requestId: string, sentAt: Date): string {
  return [
    message,
    '',
    '-- ',
    `Request: ${requestId}`,
    `Firm: ${singleLine(ctx.firmName)} (${ctx.firmId})`,
    `User: ${ctx.email} (${roleLabel(ctx.role)})`,
    `Page: ${ctx.fromPath ?? NOT_GIVEN}`,
    `Browser: ${ctx.userAgent ? singleLine(ctx.userAgent) : NOT_GIVEN}`,
    `Time: ${utc(sentAt)}`,
  ].join('\n')
}
