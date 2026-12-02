# Help menu and Contact support form — design

Checklist item 3. Decided by the launch manager on 2026-12-01 from the owner's "Support at launch" decision (`launch/decisions.md`, 2026-11-17): a Help menu in the app with help articles and a Contact support form that includes the firm, user, page and browser, and a "reply within one business day" promise.

## What users see

- **Help menu** in the app header, left of the Account menu, for every role (admin, manager, consultant):
  - **Help centre** opens `NEXT_PUBLIC_HELP_URL` in a new tab. Hidden when the variable is unset or isn't an `http(s)://` URL. No host is written into `src/` (`src/lib/no-hard-coded-hosts.test.ts`).
  - **Contact support** goes to `/f/{firmId}/support?from=<current path>`.
- **Contact support page** `/f/{firmId}/support` (all roles):
  - Subject (required, up to 150 characters, one line) and Message (required, up to 5,000 characters).
  - A "We'll include:" list: firm name and id, the user's email and role, the page they came from, their browser (user agent) and "the time you send it".
  - `from` is accepted only as a same-app path starting with `/f/` (no `//`, backslashes, control characters, or anything that would resolve to another origin; up to 500 characters); anything else is dropped and shown as "Not given".
  - After sending: "Thanks — we usually reply within one business day." If the email failed but the request was stored: "Thanks — we've received your request. We usually reply within one business day."
  - When `SUPPORT_EMAIL`, the from address (`NOTIFY_FROM`) or the mail transport (`RESEND_API_KEY`, or `EMAIL_TRANSPORT=mailpit` locally) is missing, the form is shown disabled with "The support form isn't set up yet."

## Storage and rules (database)

Migration `20261201000054_support_requests.sql`:

- Table `support_requests`: `id`, `firm_id` (→ firms), `user_id` (→ profiles, set null on delete), `subject` (1–150, one line), `message` (1–5,000), `from_path` (null or `/f/…`, ≤ 500), `user_agent` (≤ 500), `created_at`, `email_status` (null until recorded, then `sent` or `failed`).
- RLS on, all privileges revoked from `anon` and `authenticated`, no policies: no firm member can read or write it directly. Only the service role (the owner, through the Supabase dashboard) reads it. No audit trigger, because `audit_log` is readable by firm admins.
- `support_request_create(p_firm, p_subject, p_message, p_from_path, p_user_agent) returns uuid` — `security definer`, `set search_path = ''`. Refuses non-members (`42501`), checks lengths (`SUPPORT_SUBJECT_INVALID`, `SUPPORT_MESSAGE_INVALID`), drops an invalid `from_path`, cuts the user agent to 500 characters, and enforces limits under advisory locks (user, then firm): 5 per user per rolling hour (across firms, `SUPPORT_LIMIT_USER`) and 20 per firm per rolling day (`SUPPORT_LIMIT_FIRM`).
- `support_request_finish(p_id, p_sent boolean)` — only the user who created the request, once (`SUPPORT_STATE` otherwise).

## Email

- After storing, the server action sends through `src/lib/email/send.ts` to `SUPPORT_EMAIL`, from `NOTIFY_FROM`, Reply-To the user's email, subject `Support: <subject> — <firm name>` (with `testPrefixed`, so "[TEST] " on the Test site), plain-text body with the message and all details, and the request id as the idempotency key. Then `support_request_finish` records `sent` or `failed`.
- The user agent is read from the request headers on the server, not from the form, so what is shown is what is sent.

## Code

- `src/modules/support/`: `context.ts` (pure: `safeFromPath`, `helpCentreUrl`, `supportReady`, email building), `submit.ts` (orchestration with injected dependencies), `data.ts` (RPCs), `actions.ts` (server action).
- `src/components/help-menu.tsx` (client), wired into `src/app/f/[firmId]/layout.tsx`.
- `src/app/f/[firmId]/support/` page and form.

## Tests

- Unit: path check, help URL check, readiness, email building, submit flow (store → send → record; failure recorded and still "received"; limits shown).
- Integration: membership, consultants allowed, cross-firm refused, lengths, both limits, finish only by the creator and once, no direct table access.
- E2E: Help menu for each role and its links; the form sends, Mailpit receives the email with the details; the not-set-up state on a second server started without `SUPPORT_EMAIL` (port 3001).
