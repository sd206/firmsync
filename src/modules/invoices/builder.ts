import { multiplyMoney, percentOfMoney, sumMoney } from '@/lib/domain/money'
import { fail, ok, type Result } from '@/lib/result'
import type { Candidate } from './data'
import { manualLineSchema } from './schemas'

/** Same limit as create_invoice_draft (INVOICE_TOO_MANY_LINES). */
export const MAX_BUILDER_LINES = 20

export type BuilderManualLine = { description: string; quantity: string; unitPrice: string }

/**
 * The builder's manual-line rows (parallel form arrays) as validated lines.
 * Rows with no description and no unit price are skipped; any other row must be a valid line.
 */
export function parseBuilderManualLines(
  descriptions: string[],
  quantities: string[],
  unitPrices: string[],
): Result<BuilderManualLine[]> {
  const lines: BuilderManualLine[] = []
  const rows = Math.max(descriptions.length, quantities.length, unitPrices.length)
  for (let i = 0; i < rows; i++) {
    const row = { description: descriptions[i] ?? '', quantity: quantities[i] ?? '', unitPrice: unitPrices[i] ?? '' }
    // The quantity starts at 1, so a row with no description and no price is an untouched row.
    if (!row.description.trim() && !row.unitPrice.trim()) continue
    const parsed = manualLineSchema.safeParse(row)
    if (!parsed.success) return fail(`Manual line ${i + 1}: ${parsed.error.issues[0]?.message ?? 'Check this line.'}`)
    lines.push(parsed.data)
  }
  if (lines.length > MAX_BUILDER_LINES) {
    return fail(`A new invoice can have up to ${MAX_BUILDER_LINES} manual lines. Add more on the draft.`)
  }
  return ok(lines)
}

export type BuilderSummary = {
  consultantsIncluded: number
  consultantsListed: number
  hours: string
  manualLineCount: number
  subtotal: string
  /** Always none when the draft is created; a discount is set on the draft. */
  discount: string
  tax: string
  total: string
  /** False when the draft would have no lines (the database refuses it). */
  billable: boolean
}

/**
 * What the draft will total, computed exactly as create_invoice_draft does:
 * one time line per candidate group at round(hours * rate, 2), manual lines at
 * round(quantity * unit price, 2), tax round(subtotal * pct / 100, 2).
 */
export function builderSummary(input: {
  candidates: Candidate[]
  included: ReadonlySet<string>
  manualLines: { quantity: string; unitPrice: string }[]
  taxPercent: string
}): BuilderSummary {
  const listed = new Set(input.candidates.map((c) => c.consultantId))
  const groups = input.candidates.filter((c) => input.included.has(c.consultantId))
  const amounts = [
    ...groups.map((c) => multiplyMoney(c.hours, c.rate)),
    ...input.manualLines.map((l) => multiplyMoney(l.quantity, l.unitPrice)),
  ]
  const subtotal = sumMoney(amounts)
  const discount = '0.00'
  const tax = percentOfMoney(subtotal, input.taxPercent)
  return {
    consultantsIncluded: [...listed].filter((id) => input.included.has(id)).length,
    consultantsListed: listed.size,
    hours: sumMoney(groups.map((c) => c.hours)),
    manualLineCount: input.manualLines.length,
    subtotal,
    discount,
    tax,
    total: sumMoney([subtotal, tax]),
    billable: amounts.length > 0,
  }
}
