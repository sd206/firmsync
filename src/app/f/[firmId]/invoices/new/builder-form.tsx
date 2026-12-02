'use client'

import { useMemo, useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatMoney } from '@/lib/domain/money'
import type { FormResult } from '@/lib/form'
import { createDraftAction } from '@/modules/invoices/actions'
import { builderSummary, MAX_BUILDER_LINES } from '@/modules/invoices/builder'
import type { Candidate } from '@/modules/invoices/data'
import { manualLineSchema } from '@/modules/invoices/schemas'

const th = 'py-2 pr-4 font-medium'
const td = 'py-2 pr-4'

type Row = { key: number; description: string; quantity: string; unitPrice: string }

export function BuilderForm({
  firmId,
  clientId,
  periodStart,
  periodEnd,
  templateId,
  candidates,
  currency,
  taxPercent,
}: {
  firmId: string
  clientId: string
  periodStart: string
  periodEnd: string
  templateId: string
  candidates: Candidate[]
  currency: string
  taxPercent: string
}) {
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<FormResult<unknown> | null>(null)
  const listed = useMemo(() => [...new Set(candidates.map((c) => c.consultantId))], [candidates])
  const [included, setIncluded] = useState<ReadonlySet<string>>(() => new Set(listed))
  const [rows, setRows] = useState<Row[]>([])
  const [nextKey, setNextKey] = useState(1)

  // Only complete, valid manual lines count towards the summary; the server checks every non-blank row.
  const validLines = rows.flatMap((r) => {
    const p = manualLineSchema.safeParse(r)
    return p.success ? [p.data] : []
  })
  const summary = builderSummary({ candidates, included, manualLines: validLines, taxPercent })
  const money = (v: string) => formatMoney(v, currency)
  const seen = new Set<string>()

  const toggle = (id: string, on: boolean) =>
    setIncluded((prev) => {
      const next = new Set(prev)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })
  const setRow = (key: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  return (
    <form
      className="mt-6 flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (!summary.billable) return
        const fd = new FormData(e.currentTarget)
        // Every listed consultant ticked = all consultants (null): the draft then also picks up
        // consultants whose hours fall only in a later, wider period.
        if (listed.every((id) => included.has(id))) fd.set('allConsultants', '1')
        startTransition(async () => {
          // On success the action redirects to the new draft.
          setResult(await createDraftAction(firmId, fd))
        })
      }}
    >
      <input type="hidden" name="clientId" value={clientId} />
      <input type="hidden" name="periodStart" value={periodStart} />
      <input type="hidden" name="periodEnd" value={periodEnd} />
      <input type="hidden" name="templateId" value={templateId} />

      <section aria-labelledby="builder-hours-h">
        <h2 id="builder-hours-h" className="text-lg font-medium">
          Approved hours
        </h2>
        {candidates.length === 0 ? (
          <p className="mt-2 text-sm" data-testid="no-hours">
            No approved, uninvoiced hours for this client in that period. Add a manual line to bill a fee, or choose
            another client or period.
          </p>
        ) : (
          <table className="mt-2 w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th scope="col" className={th}>
                  Include
                </th>
                <th scope="col" className={th}>
                  Consultant
                </th>
                <th scope="col" className={th}>
                  Project
                </th>
                <th scope="col" className={th}>
                  Rate
                </th>
                <th scope="col" className={th}>
                  Hours
                </th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((c) => {
                const first = !seen.has(c.consultantId)
                seen.add(c.consultantId)
                return (
                  <tr key={`${c.consultantId}|${c.projectId}|${c.rate}`} className="border-b">
                    <td className={td}>
                      {first && (
                        <input
                          type="checkbox"
                          name="consultant"
                          value={c.consultantId}
                          checked={included.has(c.consultantId)}
                          onChange={(e) => toggle(c.consultantId, e.target.checked)}
                          aria-label={`Include ${c.consultantName}`}
                        />
                      )}
                    </td>
                    <td className={td}>{c.consultantName}</td>
                    <td className={td}>{c.projectName}</td>
                    <td className={td}>{c.rate}</td>
                    <td className={td}>{c.hours}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      <section aria-labelledby="builder-manual-h">
        <h2 id="builder-manual-h" className="text-lg font-medium">
          Manual lines
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Optional: fees or other charges. You can also add them on the draft.</p>
        {rows.length > 0 && (
          <ul className="mt-2 flex flex-col gap-2">
            {rows.map((r, i) => (
              <li key={r.key} className="flex flex-wrap items-end gap-2">
                <Input
                  name="manualDescription"
                  aria-label={`Manual line ${i + 1} description`}
                  placeholder="Description"
                  value={r.description}
                  onChange={(e) => setRow(r.key, { description: e.target.value })}
                  className="w-64"
                />
                <Input
                  name="manualQuantity"
                  aria-label={`Manual line ${i + 1} quantity`}
                  placeholder="Quantity"
                  inputMode="decimal"
                  value={r.quantity}
                  onChange={(e) => setRow(r.key, { quantity: e.target.value })}
                  className="w-24"
                />
                <Input
                  name="manualUnitPrice"
                  aria-label={`Manual line ${i + 1} unit price`}
                  placeholder="Unit price"
                  inputMode="decimal"
                  value={r.unitPrice}
                  onChange={(e) => setRow(r.key, { unitPrice: e.target.value })}
                  className="w-32"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                >
                  Remove line {i + 1}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {rows.length < MAX_BUILDER_LINES && (
          <Button
            type="button"
            variant="outline"
            className="mt-2"
            onClick={() => {
              setRows((rs) => [...rs, { key: nextKey, description: '', quantity: '1', unitPrice: '' }])
              setNextKey((k) => k + 1)
            }}
          >
            Add manual line
          </Button>
        )}
      </section>

      <section aria-labelledby="builder-summary-h" className="rounded border p-4">
        <h2 id="builder-summary-h" className="text-lg font-medium">
          Summary
        </h2>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm" data-testid="builder-summary">
          <dt className="text-muted-foreground">Consultants included</dt>
          <dd data-testid="summary-consultants">
            {summary.consultantsIncluded} of {summary.consultantsListed}
          </dd>
          <dt className="text-muted-foreground">Total hours</dt>
          <dd data-testid="summary-hours" className="tabular-nums">
            {summary.hours}
          </dd>
          <dt className="text-muted-foreground">Manual lines</dt>
          <dd data-testid="summary-manual">{summary.manualLineCount}</dd>
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd data-testid="summary-subtotal" className="tabular-nums">
            {money(summary.subtotal)}
          </dd>
          <dt className="text-muted-foreground">Discount</dt>
          <dd data-testid="summary-discount" className="tabular-nums">
            {money(summary.discount)} <span className="text-muted-foreground">(add one on the draft)</span>
          </dd>
          <dt className="text-muted-foreground">Tax ({taxPercent}%)</dt>
          <dd data-testid="summary-tax" className="tabular-nums">
            {money(summary.tax)}
          </dd>
          <dt className="font-medium">Total</dt>
          <dd data-testid="summary-total" className="font-medium tabular-nums">
            {money(summary.total)}
          </dd>
        </dl>
      </section>

      {result && !result.ok && (
        <p role="alert" className="text-sm text-destructive">
          {result.error}
        </p>
      )}
      <div className="flex flex-col gap-2">
        {!summary.billable && (
          <p id="builder-nothing" className="text-sm" data-testid="nothing-to-bill">
            Nothing to bill yet. Include a consultant&apos;s hours or add a manual line to create a draft.
          </p>
        )}
        <div>
          <Button
            type="submit"
            disabled={pending || !summary.billable}
            aria-describedby={summary.billable ? undefined : 'builder-nothing'}
          >
            Create draft
          </Button>
        </div>
      </div>
    </form>
  )
}
