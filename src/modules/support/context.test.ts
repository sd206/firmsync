import { describe, expect, it } from 'vitest'
import {
  checkSupportInput,
  cleanUserAgent,
  helpCentreUrl,
  includedDetails,
  roleLabel,
  safeFromPath,
  supportAddresses,
  supportBody,
  supportReady,
  supportSubject,
  type SupportContext,
} from './context'

const FIRM = '0b6f1c2e-3d4a-4b5c-8d9e-0f1a2b3c4d5e'
const CTX: SupportContext = {
  firmId: FIRM,
  firmName: 'Demo Consulting',
  email: 'pat@demo-consulting.test',
  role: 'consultant',
  fromPath: `/f/${FIRM}/timesheet`,
  userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131',
}

describe('safeFromPath', () => {
  it('accepts a same-app path under /f/', () => {
    expect(safeFromPath(`/f/${FIRM}/invoices/unpaid`)).toBe(`/f/${FIRM}/invoices/unpaid`)
    expect(safeFromPath(`/f/${FIRM}`)).toBe(`/f/${FIRM}`)
  })

  it.each([
    ['empty', ''],
    ['missing', null],
    ['another site', 'https://evil.example/f/x'],
    ['protocol-relative', '//evil.example/f/x'],
    ['double slash inside', '/f//evil.example'],
    ['backslash', '/f/x\\evil'],
    ['outside /f/', '/login'],
    ['query string', '/f/x?next=https://evil.example'],
    ['control characters', '/f/x\n'],
    ['javascript', 'javascript:alert(1)'],
    ['too long', `/f/${'a'.repeat(500)}`],
  ])('rejects %s', (_label, value) => {
    expect(safeFromPath(value)).toBeNull()
  })
})

describe('cleanUserAgent', () => {
  it('keeps one line of up to 500 characters, or null', () => {
    expect(cleanUserAgent(' Mozilla/5.0\r\n(test) ')).toBe('Mozilla/5.0 (test)')
    expect(cleanUserAgent('u'.repeat(900))).toHaveLength(500)
    expect(cleanUserAgent('  ')).toBeNull()
    expect(cleanUserAgent(null)).toBeNull()
  })
})

describe('helpCentreUrl', () => {
  it('is null when unset or blank, so the Help centre item is hidden', () => {
    expect(helpCentreUrl(undefined)).toBeNull()
    expect(helpCentreUrl('  ')).toBeNull()
  })

  it('accepts only http(s) URLs', () => {
    expect(helpCentreUrl(' https://help.example.test/articles ')).toBe('https://help.example.test/articles')
    expect(helpCentreUrl('javascript:alert(1)')).toBeNull()
    expect(helpCentreUrl('not a url')).toBeNull()
    expect(helpCentreUrl('/help')).toBeNull()
  })
})

describe('supportReady and supportAddresses', () => {
  const READY = { RESEND_API_KEY: 're_x', NOTIFY_FROM: 'VeriTreo <alerts@x.test>', SUPPORT_EMAIL: 'support@x.test' }

  it('needs SUPPORT_EMAIL, a from address and a mail transport', () => {
    expect(supportReady(READY)).toBe(true)
    expect(supportReady({ ...READY, SUPPORT_EMAIL: undefined })).toBe(false)
    expect(supportReady({ ...READY, SUPPORT_EMAIL: 'not-an-address' })).toBe(false)
    expect(supportReady({ ...READY, NOTIFY_FROM: undefined })).toBe(false)
    expect(supportReady({ ...READY, RESEND_API_KEY: undefined })).toBe(false)
  })

  it('works with the local Mailpit transport instead of Resend', () => {
    expect(supportReady({ EMAIL_TRANSPORT: 'mailpit', NOTIFY_FROM: 'alerts@x.test', SUPPORT_EMAIL: 'support@x.test' })).toBe(true)
  })

  it('sends to SUPPORT_EMAIL from NOTIFY_FROM as written', () => {
    expect(supportAddresses({ ...READY, SUPPORT_EMAIL: ' Support@X.test ' })).toEqual({
      to: 'support@x.test',
      from: 'VeriTreo <alerts@x.test>',
    })
    expect(supportAddresses({ ...READY, SUPPORT_EMAIL: '' })).toBeNull()
  })
})

describe('roleLabel', () => {
  it('capitalises the role', () => {
    expect(roleLabel('admin')).toBe('Admin')
    expect(roleLabel('manager')).toBe('Manager')
    expect(roleLabel('consultant')).toBe('Consultant')
  })
})

describe('checkSupportInput', () => {
  it('trims the subject to one line and normalises line endings in the message', () => {
    expect(checkSupportInput({ subject: '  Invoice\tPDF  ', message: ' Hi\r\nthere \n' })).toEqual({
      ok: true,
      data: { subject: 'Invoice PDF', message: 'Hi\nthere' },
    })
  })

  it('needs both fields', () => {
    const r = checkSupportInput({ subject: ' ', message: '\n' })
    expect(r.ok).toBe(false)
    expect(!r.ok && r.fieldErrors).toEqual({ subject: 'Enter a subject.', message: 'Enter a message.' })
  })

  it('limits the subject to 150 characters and the message to 5,000', () => {
    expect(checkSupportInput({ subject: 's'.repeat(150), message: 'm'.repeat(5000) }).ok).toBe(true)
    const r = checkSupportInput({ subject: 's'.repeat(151), message: 'm'.repeat(5001) })
    expect(!r.ok && r.fieldErrors).toEqual({
      subject: 'Keep the subject to 150 characters or fewer.',
      message: 'Keep the message to 5,000 characters or fewer.',
    })
  })
})

describe('supportSubject', () => {
  it('names the subject and the firm', () => {
    expect(supportSubject('Invoice PDF looks wrong', 'Demo Consulting', undefined)).toBe(
      'Support: Invoice PDF looks wrong — Demo Consulting',
    )
  })

  it('is marked on the Test site, and keeps a firm name to one line', () => {
    expect(supportSubject('Help', 'Demo\r\nConsulting', 'test')).toBe('[TEST] Support: Help — Demo Consulting')
  })
})

describe('includedDetails', () => {
  it('lists what is sent with the request', () => {
    expect(includedDetails(CTX)).toEqual([
      ['Firm', `Demo Consulting (${FIRM})`],
      ['Your email', 'pat@demo-consulting.test'],
      ['Your role', 'Consultant'],
      ['Page you came from', `/f/${FIRM}/timesheet`],
      ['Browser', 'Mozilla/5.0 (Windows NT 10.0) Chrome/131'],
      ['Time', 'When you send it'],
    ])
  })

  it('says when the page or browser is unknown', () => {
    const d = includedDetails({ ...CTX, fromPath: null, userAgent: null })
    expect(d[3]).toEqual(['Page you came from', 'Not given'])
    expect(d[4]).toEqual(['Browser', 'Not given'])
  })
})

describe('supportBody', () => {
  it('has the message, then every detail', () => {
    const body = supportBody(CTX, 'The logo is cut off.\nSee invoice 12.', 'req-1', new Date('2026-12-02T10:15:30.123Z'))
    expect(body).toBe(
      [
        'The logo is cut off.',
        'See invoice 12.',
        '',
        '-- ',
        'Request: req-1',
        `Firm: Demo Consulting (${FIRM})`,
        'User: pat@demo-consulting.test (Consultant)',
        `Page: /f/${FIRM}/timesheet`,
        'Browser: Mozilla/5.0 (Windows NT 10.0) Chrome/131',
        'Time: 2026-12-02 10:15:30 UTC',
      ].join('\n'),
    )
  })
})
