import { defineConfig, devices } from '@playwright/test'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.test.local' })

// Bill inbox: a configured (fake) Resend setup for the test build; no mail is ever received in tests.
process.env.INBOUND_DOMAINS ??= 'test.resend.app'
process.env.RESEND_API_KEY ??= 're_test_not_real'
process.env.RESEND_INBOUND_SECRET ??= 'whsec_dGVzdC1vbmx5LXNlY3JldA=='
// Invoice emails go to the local Mailpit (bundled with local Supabase), never to Resend.
process.env.EMAIL_TRANSPORT ??= 'mailpit'
process.env.INVOICE_EMAIL_FROM ??= 'invoices@veritreo.test'
// Contact support emails go to Mailpit too; the Help centre link is built into the app at build time.
process.env.NOTIFY_FROM ??= 'VeriTreo <alerts@veritreo.test>'
process.env.SUPPORT_EMAIL ??= 'support@veritreo.test'
process.env.NEXT_PUBLIC_HELP_URL ??= 'https://help.veritreo.test/'

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  fullyParallel: false,
  expect: { timeout: 15_000 },
  use: { baseURL: 'http://localhost:3000' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Started in order. The second server reuses the first one's build without SUPPORT_EMAIL, for the
  // Contact support "not set up" state (tests/e2e/support.spec.ts).
  webServer: [
    {
      command: 'npm run build && npm run start',
      port: 3000,
      timeout: 240_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npx next start -p 3001',
      port: 3001,
      timeout: 60_000,
      reuseExistingServer: !process.env.CI,
      env: { SUPPORT_EMAIL: '' },
    },
  ],
})
