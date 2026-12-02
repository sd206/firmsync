import { describe, expect, it } from 'vitest'
import { builderSummary, MAX_BUILDER_LINES, parseBuilderManualLines } from './builder'
import type { Candidate } from './data'

const cand = (consultantId: string, rate: string, hours: string): Candidate => ({
  consultantId,
  consultantName: consultantId,
  projectId: `p-${rate}`,
  projectName: 'Rollout',
  rate,
  hours,
  entryCount: 1,
})

describe('parseBuilderManualLines', () => {
  it('skips fully blank rows and canonicalises the rest', () => {
    expect(parseBuilderManualLines([' Setup fee ', '', '  '], ['1', '', ''], ['1,250.5', '', ' '])).toEqual({
      ok: true,
      data: [{ description: 'Setup fee', quantity: '1.00', unitPrice: '1250.50' }],
    })
  })

  it('an untouched row (only the default quantity) counts as blank', () => {
    expect(parseBuilderManualLines([''], ['1'], [''])).toEqual({ ok: true, data: [] })
  })

  it('no rows is an empty list', () => {
    expect(parseBuilderManualLines([], [], [])).toEqual({ ok: true, data: [] })
  })

  it('names the line that is wrong', () => {
    expect(parseBuilderManualLines(['Fee', 'Travel'], ['1', '0'], ['10', '5'])).toEqual({
      ok: false,
      error: 'Manual line 2: Enter a quantity above 0.',
    })
    expect(parseBuilderManualLines(['', ''], ['', '1'], ['', '5'])).toEqual({
      ok: false,
      error: 'Manual line 2: Enter a description.',
    })
  })

  it(`allows up to ${MAX_BUILDER_LINES} lines`, () => {
    const n = (k: number, v: string) => Array.from({ length: k }, () => v)
    expect(parseBuilderManualLines(n(20, 'Fee'), n(20, '1'), n(20, '1')).ok).toBe(true)
    expect(parseBuilderManualLines(n(21, 'Fee'), n(21, '1'), n(21, '1'))).toEqual({
      ok: false,
      error: 'A new invoice can have up to 20 manual lines. Add more on the draft.',
    })
  })
})

describe('builderSummary', () => {
  const candidates = [cand('ann', '133.33', '7.33'), cand('ann', '150.50', '6'), cand('bob', '100', '2.25')]

  it('totals every ticked consultant, rounding each line like the database', () => {
    expect(
      builderSummary({ candidates, included: new Set(['ann', 'bob']), manualLines: [], taxPercent: '8.25' }),
    ).toEqual({
      consultantsIncluded: 2,
      consultantsListed: 2,
      hours: '15.58',
      manualLineCount: 0,
      subtotal: '2105.31', // 977.31 + 903.00 + 225.00
      discount: '0.00',
      tax: '173.69', // 173.688075
      total: '2279.00',
      billable: true,
    })
  })

  it('updates when a consultant is unticked and manual lines are added', () => {
    const s = builderSummary({
      candidates,
      included: new Set(['bob']),
      manualLines: [
        { quantity: '1.00', unitPrice: '250.00' },
        { quantity: '2.50', unitPrice: '33.34' },
      ],
      taxPercent: '0.00',
    })
    expect(s).toMatchObject({
      consultantsIncluded: 1,
      hours: '2.25',
      manualLineCount: 2,
      subtotal: '558.35',
      tax: '0.00',
      total: '558.35',
      billable: true,
    })
  })

  it('nothing ticked and no manual lines is not billable', () => {
    expect(builderSummary({ candidates, included: new Set(), manualLines: [], taxPercent: '5' })).toMatchObject({
      consultantsIncluded: 0,
      hours: '0.00',
      subtotal: '0.00',
      total: '0.00',
      billable: false,
    })
    expect(builderSummary({ candidates: [], included: new Set(), manualLines: [], taxPercent: '5' }).billable).toBe(false)
  })

  it('manual lines alone are billable', () => {
    expect(
      builderSummary({
        candidates: [],
        included: new Set(),
        manualLines: [{ quantity: '1.00', unitPrice: '10.00' }],
        taxPercent: '10',
      }),
    ).toMatchObject({ subtotal: '10.00', tax: '1.00', total: '11.00', billable: true })
  })
})
