import { test, expect, type Page } from '@playwright/test'
import { adminDb, newFirm, TEST_PASSWORD } from '../integration/helpers'

// playwright.config.ts: support email goes to the local Mailpit (EMAIL_TRANSPORT=mailpit,
// SUPPORT_EMAIL=support@veritreo.test, NOTIFY_FROM=VeriTreo <alerts@veritreo.test>), the Help centre
// link is https://help.veritreo.test/, and a second server on :3001 runs without SUPPORT_EMAIL.
const MAILPIT = (process.env.MAILPIT_URL || 'http://127.0.0.1:54424').replace(/\/$/, '')
const NOT_SET_UP_SERVER = 'http://localhost:3001'
const HELP_URL = process.env.NEXT_PUBLIC_HELP_URL as string
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL as string
const THANKS = 'Thanks — we usually reply within one business day.'

type MailpitSummary = { ID: string; Subject: string }
type MailpitMessage = {
  From: { Name: string; Address: string }
  To: { Address: string }[]
  ReplyTo: { Address: string }[]
  Subject: string
  Text: string
}

async function login(page: Page, email: string, base = '') {
  await page.goto(`${base}/login`)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(TEST_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

const helpButton = (page: Page) => page.getByRole('button', { name: 'Help', exact: true })

async function mailWithSubject(subject: string): Promise<MailpitSummary[]> {
  const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`subject:"${subject}"`)}`)
  const json = (await res.json()) as { messages: MailpitSummary[] }
  return json.messages ?? []
}

test('every role has a Help menu with the help centre and Contact support', async ({ page }) => {
  const f = await newFirm('Demo Consulting')
  for (const user of [f.admin, f.manager]) {
    await login(page, user.email)
    await page.goto(`/f/${f.firmId}`)
    await helpButton(page).click()
    await expect(page.getByRole('link', { name: 'Help centre' })).toHaveAttribute('href', HELP_URL)
    await expect(page.getByRole('link', { name: 'Contact support' })).toBeVisible()
    await page.context().clearCookies()
  }

  await login(page, f.consultant.email)
  await page.goto(`/f/${f.firmId}/timesheet`)
  await helpButton(page).click()
  const help = page.getByRole('link', { name: 'Help centre' })
  await expect(help).toHaveAttribute('href', HELP_URL)
  await expect(help).toHaveAttribute('target', '_blank')
  await expect(help).toHaveAttribute('rel', /noopener/)

  await page.getByRole('link', { name: 'Contact support' }).click()
  await expect(page).toHaveURL(
    new RegExp(`/f/${f.firmId}/support\\?from=${encodeURIComponent(`/f/${f.firmId}/timesheet`)}$`),
  )
  await expect(page.getByRole('heading', { name: 'Contact support' })).toBeVisible()
  const included = page.getByTestId('support-included')
  await expect(included).toContainText(`Demo Consulting (${f.firmId})`)
  await expect(included).toContainText(f.consultant.email)
  await expect(included).toContainText('Consultant')
  await expect(included).toContainText(`/f/${f.firmId}/timesheet`)
  await expect(included).toContainText('Mozilla/5.0')
  await expect(included).toContainText('When you send it')
})

test('a consultant sends a request; support gets an email with the details', async ({ page }) => {
  const f = await newFirm('Demo Consulting')
  const subject = `Timesheet will not submit ${crypto.randomUUID().slice(0, 8)}`
  await login(page, f.consultant.email)
  await page.goto(`/f/${f.firmId}/support?from=${encodeURIComponent(`/f/${f.firmId}/timesheet`)}`)

  await page.getByLabel('Subject').fill(subject)
  await page.getByLabel('Message').fill('The Submit button does nothing on this week.\nI tried twice.')
  await page.getByRole('button', { name: 'Send to support' }).click()
  await expect(page.getByRole('status')).toHaveText(THANKS)

  await expect.poll(async () => (await mailWithSubject(subject)).length).toBe(1)
  const [summary] = await mailWithSubject(subject)
  const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${summary.ID}`)).json()) as MailpitMessage
  expect(msg.Subject).toBe(`Support: ${subject} — Demo Consulting`)
  expect(msg.From).toEqual({ Name: 'VeriTreo', Address: 'alerts@veritreo.test' })
  expect(msg.To.map((t) => t.Address)).toEqual([SUPPORT_EMAIL])
  expect(msg.ReplyTo.map((r) => r.Address)).toEqual([f.consultant.email])
  expect(msg.Text).toContain('The Submit button does nothing on this week.\nI tried twice.')
  expect(msg.Text).toContain(`Firm: Demo Consulting (${f.firmId})`)
  expect(msg.Text).toContain(`User: ${f.consultant.email} (Consultant)`)
  expect(msg.Text).toContain(`Page: /f/${f.firmId}/timesheet`)
  expect(msg.Text).toMatch(/Browser: Mozilla\/5\.0 .+/)
  expect(msg.Text).toMatch(/Time: \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC/)

  const { data } = await adminDb().from('support_requests').select('id, email_status, from_path').eq('subject', subject)
  expect(data).toHaveLength(1)
  expect(data![0]).toMatchObject({ email_status: 'sent', from_path: `/f/${f.firmId}/timesheet` })
  expect(msg.Text).toContain(`Request: ${data![0].id}`)
})

test('a page outside the app is not passed on as where the user came from', async ({ page }) => {
  const f = await newFirm('Demo Consulting')
  await login(page, f.manager.email)
  await page.goto(`/f/${f.firmId}/support?from=${encodeURIComponent('https://evil.example/f/x')}`)
  await expect(page.getByTestId('support-included')).toContainText('Not given')
})

test('the limit of 5 requests an hour is explained, and what was typed is kept', async ({ page }) => {
  const f = await newFirm('Demo Consulting')
  const earlier = Array.from({ length: 5 }, (_, i) => ({
    firm_id: f.firmId,
    user_id: f.manager.id,
    subject: `Earlier ${i}`,
    message: 'Earlier request',
  }))
  const { error } = await adminDb().from('support_requests').insert(earlier)
  expect(error).toBeNull()

  await login(page, f.manager.email)
  await page.goto(`/f/${f.firmId}/support`)
  await page.getByLabel('Subject').fill('One more question')
  await page.getByLabel('Message').fill('Sorry to ask again.')
  await page.getByRole('button', { name: 'Send to support' }).click()
  // Next.js has its own empty route announcer with role="alert".
  await expect(page.locator('p[role="alert"]')).toHaveText(
    "You've sent 5 support requests in the last hour. Please wait a while before sending another.",
  )
  await expect(page.getByLabel('Subject')).toHaveValue('One more question')
})

test('without SUPPORT_EMAIL the form is shown disabled and says it is not set up', async ({ page }) => {
  const f = await newFirm('Demo Consulting')
  await login(page, f.consultant.email, NOT_SET_UP_SERVER)
  await page.goto(`${NOT_SET_UP_SERVER}/f/${f.firmId}/support`)
  await expect(page.getByTestId('support-not-set-up')).toHaveText("The support form isn't set up yet.")
  await expect(page.getByLabel('Subject')).toBeDisabled()
  await expect(page.getByLabel('Message')).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Send to support' })).toBeDisabled()
})
