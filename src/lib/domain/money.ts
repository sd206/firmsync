import { fail, ok, type Result } from '../result'

const MONEY_RE = /^\d{1,10}(\.\d{1,2})?$/

export function parseMoney(input: string): Result<string> {
  const cleaned = input.trim().replace(/,/g, '')
  if (!MONEY_RE.test(cleaned)) return fail('Enter a valid amount (up to 2 decimal places).')
  const [whole, frac = ''] = cleaned.split('.')
  return ok(`${whole}.${frac.padEnd(2, '0')}`)
}

export function formatMoney(amount: string, currency: string, locale = 'en-US'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(Number(amount))
}

const HUNDRED = BigInt(100)
const ZERO = BigInt(0)

function toCents(amount: string): bigint {
  const neg = amount.startsWith('-')
  const [whole, frac = ''] = (neg ? amount.slice(1) : amount).split('.')
  const cents = BigInt(whole || '0') * HUNDRED + BigInt(frac.padEnd(2, '0').slice(0, 2) || '0')
  return neg ? -cents : cents
}

/** Exact a - b on decimal strings via BigInt cents; canonical 2-dp result, negative allowed. */
export function subtractMoney(a: string, b: string): string {
  return fromCents(toCents(a) - toCents(b))
}

/** Exact sum of decimal strings via BigInt cents; canonical 2-dp result ('0.00' when empty). */
export function sumMoney(values: string[]): string {
  return fromCents(values.reduce((acc, v) => acc + toCents(v), ZERO))
}

/** n / d rounded half away from zero (Postgres round() on numeric); d > 0. */
function divRound(n: bigint, d: bigint): bigint {
  const neg = n < ZERO
  const abs = neg ? -n : n
  const q = (abs + d / BigInt(2)) / d
  return neg ? -q : q
}

/** Exact round(a * b, 2) on 2-dp decimal strings (e.g. hours x rate), as Postgres computes it. */
export function multiplyMoney(a: string, b: string): string {
  return fromCents(divRound(toCents(a) * toCents(b), HUNDRED))
}

/** Exact round(amount * percent / 100, 2) on 2-dp decimal strings (e.g. tax), as Postgres computes it. */
export function percentOfMoney(amount: string, percent: string): string {
  return fromCents(divRound(toCents(amount) * toCents(percent), HUNDRED * HUNDRED))
}

function fromCents(diff: bigint): string {
  const neg = diff < ZERO
  const abs = neg ? -diff : diff
  const frac = (abs % HUNDRED).toString().padStart(2, '0')
  return `${neg ? '-' : ''}${(abs / HUNDRED).toString()}.${frac}`
}

/** Money with the ISO currency code (e.g. "USD 1,234.50"); PDFs can't draw every currency symbol. */
export function formatMoneyCode(amount: string, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'code' })
    .format(Number(amount))
    .replace(/[\u00A0\u202F]/g, ' ')
}
