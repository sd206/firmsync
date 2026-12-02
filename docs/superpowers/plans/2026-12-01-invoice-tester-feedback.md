# Plan: invoice builder fixes from tester feedback

Design: `docs/superpowers/specs/2026-12-01-invoice-tester-feedback-design.md`. Test-first, one commit per task.

1. **Money helpers.** Unit tests, then `multiplyMoney(a, b)` and `percentOfMoney(amount, pct)` in
   `src/lib/domain/money.ts` (BigInt, round half away from zero, 2 dp result).
2. **Database.** Integration tests in `tests/integration/invoice-drafts.test.ts` (empty refused, no row left;
   manual-only allowed; mixed ordering; limits). Migration `20261201000053_invoice_draft_requires_lines.sql`;
   update `src/lib/supabase/types.ts`; fix tests that relied on zero-line drafts.
3. **Errors and data layer.** `db-errors` messages + unit test; `createDraft` passes `p_manual_lines`;
   `parseBuilderManualLines` (form arrays -> validated lines, blank rows skipped) with unit tests; action uses it.
4. **Builder UI.** `builderSummary` pure function + unit tests; heading, scope line, manual-line rows, summary,
   empty state, disabled Create draft. E2E tests in `tests/e2e/invoices.spec.ts`.
5. **Approval empty states.** Dashboard and Timesheet approvals copy; e2e check.
6. **Gates.** lint, typecheck, test:unit, test:int, test:e2e, check:team; fresh whole-branch review.
