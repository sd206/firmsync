'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SOMETHING_WENT_WRONG } from '@/components/use-run'
import type { FormResult } from '@/lib/form'
import { submitSupportRequestAction } from '@/modules/support/actions'
import { MAX_MESSAGE, MAX_SUBJECT } from '@/modules/support/limits'

type Props = {
  firmId: string
  /** The checked page the user came from ('' when none); sent back with the form. */
  from: string
  /** The "We'll include:" list, label and value. */
  details: [string, string][]
  /** False when this server can't send support email; the form is shown disabled. */
  ready: boolean
}

type SubmitResult = FormResult<{ emailed: boolean }>

const THANKS = 'Thanks — we usually reply within one business day.'
const RECEIVED = "Thanks — we've received your request. We usually reply within one business day."

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {message}
    </p>
  )
}

export function SupportForm({ firmId, from, details, ready }: Props) {
  // Controlled fields, so a refused send (limit, field error) keeps what the user typed.
  const [values, setValues] = useState({ subject: '', message: '' })
  const [done, setDone] = useState<string | null>(null)
  const [state, action, pending] = useActionState<SubmitResult | null, FormData>(async (_prev, fd) => {
    let r: SubmitResult
    try {
      r = await submitSupportRequestAction(firmId, fd)
    } catch (e) {
      console.error('support request failed', e)
      return { ok: false, error: SOMETHING_WENT_WRONG }
    }
    if (r.ok) setDone(r.data.emailed ? THANKS : RECEIVED)
    return r
  }, null)
  const fe = (state && !state.ok ? state.fieldErrors : undefined) ?? {}

  if (done) {
    return (
      <div className="mt-6 flex flex-col items-start gap-3">
        <p role="status" className="text-sm">
          {done}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setValues({ subject: '', message: '' })
            setDone(null)
          }}
        >
          Send another request
        </Button>
      </div>
    )
  }

  const disabled = !ready || pending

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      {!ready && (
        <p role="status" data-testid="support-not-set-up" className="rounded-md border px-3 py-2 text-sm">
          The support form isn&apos;t set up yet.
        </p>
      )}
      <input type="hidden" name="from" value={from} />
      <fieldset disabled={!ready} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="support-subject">Subject</Label>
          <Input
            id="support-subject"
            name="subject"
            required
            maxLength={MAX_SUBJECT}
            value={values.subject}
            onChange={(e) => setValues((v) => ({ ...v, subject: e.target.value }))}
            aria-invalid={!!fe.subject}
            aria-describedby={fe.subject ? 'support-subject-error' : undefined}
          />
          <FieldError id="support-subject-error" message={fe.subject} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="support-message">Message</Label>
          <textarea
            id="support-message"
            name="message"
            required
            rows={8}
            maxLength={MAX_MESSAGE}
            value={values.message}
            onChange={(e) => setValues((v) => ({ ...v, message: e.target.value }))}
            aria-invalid={!!fe.message}
            aria-describedby={fe.message ? 'support-message-error' : 'support-message-hint'}
            className="rounded-lg border border-input bg-card px-2.5 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          />
          <p id="support-message-hint" className="text-xs text-muted-foreground">
            Up to 5,000 characters. Please don&apos;t include passwords or bank details.
          </p>
          <FieldError id="support-message-error" message={fe.message} />
        </div>
      </fieldset>
      <section aria-labelledby="support-included-h" className="text-sm">
        <h2 id="support-included-h" className="font-medium">
          We&apos;ll include:
        </h2>
        <dl data-testid="support-included" className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-muted-foreground">
          {details.map(([label, value]) => (
            <div key={label} className="contents">
              <dt>{label}</dt>
              <dd className="break-all">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {state && !state.ok && !state.fieldErrors && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div>
        <Button type="submit" disabled={disabled}>
          {pending ? 'Sending…' : 'Send to support'}
        </Button>
      </div>
    </form>
  )
}
