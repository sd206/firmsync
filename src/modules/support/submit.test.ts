import { describe, expect, it, vi } from 'vitest'
import { MailNoResponseError, type SendEmail } from '@/lib/email/send'
import { fail, ok } from '@/lib/result'
import type { SupportContext } from './context'
import { NOT_SET_UP, submitSupportRequest, type SubmitDeps } from './submit'

const FIRM = '0b6f1c2e-3d4a-4b5c-8d9e-0f1a2b3c4d5e'
const ENV = { EMAIL_TRANSPORT: 'mailpit', NOTIFY_FROM: 'VeriTreo <alerts@veritreo.test>', SUPPORT_EMAIL: 'support@veritreo.test' }
const CTX: SupportContext = {
  firmId: FIRM,
  firmName: 'Demo Consulting',
  email: 'pat@demo-consulting.test',
  role: 'manager',
  fromPath: `/f/${FIRM}/invoices`,
  userAgent: 'Mozilla/5.0 (test)',
}
const NOW = new Date('2026-12-02T09:30:00Z')

function deps(over: Partial<SubmitDeps> = {}) {
  const calls: string[] = []
  const d = {
    env: ENV,
    now: () => NOW,
    create: vi.fn(async () => {
      calls.push('create')
      return ok('req-1')
    }),
    send: vi.fn<SendEmail>(async () => {
      calls.push('send')
      return { id: 'mp-1' }
    }),
    finish: vi.fn(async () => {
      calls.push('finish')
      return ok(undefined)
    }),
    ...over,
  }
  return { d, calls }
}

const INPUT = { ctx: CTX, subject: ' Invoice PDF looks wrong ', message: 'The logo is cut off.\r\n' }

describe('submitSupportRequest', () => {
  it('stores the request, emails the support mailbox, then records it as sent', async () => {
    const { d, calls } = deps()
    const r = await submitSupportRequest(d, INPUT)
    expect(r).toEqual({ ok: true, data: { emailed: true } })
    expect(calls).toEqual(['create', 'send', 'finish'])

    expect(d.create).toHaveBeenCalledWith({
      subject: 'Invoice PDF looks wrong',
      message: 'The logo is cut off.',
      fromPath: `/f/${FIRM}/invoices`,
      userAgent: 'Mozilla/5.0 (test)',
    })
    const msg = vi.mocked(d.send).mock.calls[0][0]
    expect(msg).toMatchObject({
      from: 'VeriTreo <alerts@veritreo.test>',
      to: ['support@veritreo.test'],
      replyTo: 'pat@demo-consulting.test',
      subject: 'Support: Invoice PDF looks wrong — Demo Consulting',
      idempotencyKey: 'req-1',
    })
    expect(msg.text).toContain('The logo is cut off.\n\n-- \nRequest: req-1\n')
    expect(msg.text).toContain('User: pat@demo-consulting.test (Manager)')
    expect(msg.text).toContain('Time: 2026-12-02 09:30:00 UTC')
    expect(d.finish).toHaveBeenCalledWith('req-1', true)
  })

  it('marks the email on the Test site', async () => {
    const { d } = deps({ env: { ...ENV, NEXT_PUBLIC_APP_ENV: 'test' } })
    await submitSupportRequest(d, INPUT)
    expect(vi.mocked(d.send).mock.calls[0][0].subject).toBe('[TEST] Support: Invoice PDF looks wrong — Demo Consulting')
  })

  it('refuses when the form is not set up, before storing anything', async () => {
    for (const env of [{ ...ENV, SUPPORT_EMAIL: undefined }, { ...ENV, NOTIFY_FROM: '' }, { NOTIFY_FROM: ENV.NOTIFY_FROM, SUPPORT_EMAIL: ENV.SUPPORT_EMAIL }]) {
      const { d, calls } = deps({ env, send: undefined })
      expect(await submitSupportRequest(d, INPUT)).toEqual({ ok: false, error: NOT_SET_UP })
      expect(calls).toEqual([])
    }
  })

  it('shows field errors without storing anything', async () => {
    const { d, calls } = deps()
    const r = await submitSupportRequest(d, { ...INPUT, subject: '', message: 'm'.repeat(5001) })
    expect(r.ok).toBe(false)
    expect(!r.ok && r.fieldErrors).toEqual({
      subject: 'Enter a subject.',
      message: 'Keep the message to 5,000 characters or fewer.',
    })
    expect(calls).toEqual([])
  })

  it('passes on a refusal from the database (such as a limit) without sending', async () => {
    const limit = 'Your firm has sent 20 support requests today. Please try again tomorrow.'
    const { d, calls } = deps({ create: vi.fn(async () => fail(limit)) })
    expect(await submitSupportRequest(d, INPUT)).toEqual({ ok: false, error: limit })
    expect(calls).toEqual([])
  })

  it.each([
    ['rejected', new Error('resend send failed: 422 validation_error')],
    ['unanswered', new MailNoResponseError('resend: no response (TimeoutError)')],
  ])('keeps the request and records the failure when the email is %s', async (_label, err) => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { d } = deps({ send: vi.fn<SendEmail>(async () => Promise.reject(err)) })
    expect(await submitSupportRequest(d, INPUT)).toEqual({ ok: true, data: { emailed: false } })
    expect(d.finish).toHaveBeenCalledWith('req-1', false)
    spy.mockRestore()
  })

  it('still reports success when recording the outcome fails', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { d } = deps({ finish: vi.fn(async () => fail('nope')) })
    expect(await submitSupportRequest(d, INPUT)).toEqual({ ok: true, data: { emailed: true } })
    spy.mockRestore()
  })

  it('leaves out Reply-To when the user email is not a valid address', async () => {
    const { d } = deps()
    await submitSupportRequest(d, { ...INPUT, ctx: { ...CTX, email: '' } })
    expect(vi.mocked(d.send).mock.calls[0][0].replyTo).toBeUndefined()
  })
})
