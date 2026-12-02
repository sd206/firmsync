# Invoice builder fixes from first tester feedback (2026-11-22)

Part of checklist item 25 (UI polish) plus one bug. Brief from the launch manager.

## Problems

1. **Empty drafts (bug, high).** The builder said "No approved, uninvoiced hours" but still let the tester create six $0 drafts.
2. **Scope unclear.** Nothing says an invoice bills one client's approved, uninvoiced hours for a period.
3. **No summary before creating.** You only see totals after the draft exists.
4. **Approval empty state.** "Nothing waiting" doesn't say how weeks get there.

## Design

### Database (source of truth)

New migration `20261201000053_invoice_draft_requires_lines.sql`:

- `create_invoice_draft` gains `p_manual_lines jsonb default '[]'` (array of
  `{description, quantity, unit_price}`). Adding a parameter needs `drop function` + `create function` in
  the new migration (`create or replace` can't change a signature); grants are restated. Existing
  six-argument callers keep working through the default.
- Manual lines are inserted with the same rules as `save_manual_line` (trimmed description, quantity and
  price rounded to 2 dp, `amount = round(quantity * unit_price, 2)`, column checks apply), then time lines
  are generated (which numbers time lines first and manual lines after), then totals are recalculated.
- If the draft has no lines at the end, raise `INVOICE_DRAFT_EMPTY` (the whole call rolls back, so no
  empty invoice row is left). More than 20 manual lines raises `INVOICE_TOO_MANY_LINES`; a non-array
  raises `INVOICE_LINES_INVALID`.
- Not changed: an existing draft can still lose all its lines through Regenerate or deleting a manual line;
  issuing an empty invoice is already refused (`INVOICE_EMPTY`). Fee-only invoices are created by adding
  manual lines in the builder.

`db-errors` maps the three new codes to friendly messages.

### Builder UI (`/invoices/new`)

- Heading "New client invoice", and one line before client selection: "An invoice bills one client's
  approved, uninvoiced hours for the period you choose, plus any manual lines (such as fees)."
- Consultant checkboxes become controlled state; a new "Manual lines" section (description, quantity,
  unit price; add/remove rows; blank rows are ignored).
- Summary panel above Create draft: consultants included (n of m), total hours, subtotal, discount
  (always none at creation; set it on the draft), tax at the firm's default rate, total. Computed with
  exact BigInt-cent helpers in `src/lib/domain/money.ts` that match Postgres `round(x, 2)` (half away from
  zero): per candidate group `round(hours * rate, 2)`, tax `round(base * pct / 100, 2)`.
- Empty state when there are no candidates: "No approved, uninvoiced hours for this client in that period.
  Add a manual line to bill a fee, or choose another client or period."
- Create draft is disabled while nothing would be billed (no ticked consultant with hours and no complete
  manual line). The action also validates each manual line with `manualLineSchema` and the database
  refuses an empty draft regardless.

### Approvals empty state

- Dashboard (admin/manager): when the awaiting count is 0, a line under the cards: "Nothing awaiting
  approval. Submitted weeks appear here once consultants submit them." with a link to Timesheet approvals.
- Timesheet approvals page: "Nothing waiting for approval. Submitted weeks appear here once consultants
  submit them."

## Tests

- Unit: money helpers (`multiplyMoney`, `percentOfMoney`), builder summary function, manual-line form parsing.
- Integration: empty draft refused (no hours; consultants `[]`) and no invoice row left; manual-only draft
  allowed with correct totals; mixed draft ordering; too many lines; bad JSON shape; friendly error mapping.
- E2E: empty state + disabled button; manual-only draft; summary updates when unticking; dashboard empty
  approval message.

## Out of scope

Bulk invoicing (owner decision pending).
