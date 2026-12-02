# Help menu and Contact support form — plan

Design: `docs/superpowers/specs/2026-12-01-help-menu-support-form-design.md`. Branch `feat/help-menu-support-form` from `fix/invoice-tester-feedback` (f5222b7). Each step: failing test first, then code, then the test passes, then commit.

1. **Database.** Write `tests/integration/support-requests.test.ts` (membership, consultant allowed, cross-firm refused, lengths, bad `from` dropped, user and firm limits, finish rules, no direct table access). Add migration `20261201000054_support_requests.sql`; `npx supabase db reset`; tests pass. Regenerate `src/lib/supabase/types.ts`. Add error messages to `src/lib/db-errors.ts`.
2. **Pure helpers.** `src/modules/support/context.test.ts` then `context.ts`: `safeFromPath`, `helpCentreUrl`, `supportReady`, `supportSubject`, `supportBody`, `roleLabel`.
3. **Submit flow.** `src/modules/support/submit.test.ts` then `submit.ts` (validate → create → send → finish), `data.ts`, `actions.ts`.
4. **UI.** `src/components/help-menu.tsx` in the firm layout; `src/app/f/[firmId]/support/page.tsx` and `support-form.tsx`.
5. **E2E.** `tests/e2e/support.spec.ts`; `playwright.config.ts` sets `SUPPORT_EMAIL`, `NOTIFY_FROM`, `NEXT_PUBLIC_HELP_URL` and starts a second server on :3001 without `SUPPORT_EMAIL` for the not-set-up state.
6. **Docs.** `.env.example`, `README.md` (Support section and variables), `docs/ARCHITECTURE.md` (env vars, migrations count).
7. **Gates and review.** lint, typecheck, test:unit, test:int, test:e2e, check:team; one whole-branch review.
