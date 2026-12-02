import { describe, expect, it } from 'vitest'
import {
  formatMoney,
  formatMoneyCode,
  multiplyMoney,
  parseMoney,
  percentOfMoney,
  subtractMoney,
  sumMoney,
} from './money'

describe('multiplyMoney', () => {
  it('rounds the product to cents, half away from zero (as Postgres round(x, 2))', () => {
    expect(multiplyMoney('7.33', '133.33')).toBe('977.31') // 977.3089
    expect(multiplyMoney('15.50', '133.33')).toBe('2066.62') // 2066.615
    expect(multiplyMoney('0.5', '0.01')).toBe('0.01') // 0.005
    expect(multiplyMoney('1', '250')).toBe('250.00')
    expect(multiplyMoney('0', '99.99')).toBe('0.00')
    expect(multiplyMoney('-0.5', '0.01')).toBe('-0.01')
  })
  it('stays exact for large values', () => {
    expect(multiplyMoney('9999999.99', '9999999999.99')).toBe('99999999899900000.00') // (1e7 - 0.01)(1e10 - 0.01) = ...900000.0001
  })
})

describe('percentOfMoney', () => {
  it('rounds amount * pct / 100 to cents, half away from zero', () => {
    expect(percentOfMoney('977.31', '8.25')).toBe('80.63') // 80.628075
    expect(percentOfMoney('879.58', '8.25')).toBe('72.57') // 72.56535
    expect(percentOfMoney('100.00', '0')).toBe('0.00')
    expect(percentOfMoney('0.10', '5')).toBe('0.01') // 0.005
    expect(percentOfMoney('2066.62', '100')).toBe('2066.62')
  })
})

describe('parseMoney', () => {
  it('canonicalises valid input', () => {
    expect(parseMoney('1,250.5')).toEqual({ ok: true, data: '1250.50' })
    expect(parseMoney('0')).toEqual({ ok: true, data: '0.00' })
    expect(parseMoney('  12 ')).toEqual({ ok: true, data: '12.00' })
  })
  it.each(['-5', '1.234', 'abc', ''])('rejects %j', (input) => {
    expect(parseMoney(input).ok).toBe(false)
  })
})

describe('formatMoney', () => {
  it('formats with currency and locale', () => {
    expect(formatMoney('1250.5', 'USD', 'en-US')).toBe('$1,250.50')
  })
})

describe('subtractMoney', () => {
  it('subtracts exactly', () => {
    expect(subtractMoney('150.00', '90.00')).toBe('60.00')
    expect(subtractMoney('90', '150.5')).toBe('-60.50')
    expect(subtractMoney('0.10', '0.20')).toBe('-0.10')
    expect(subtractMoney('5.00', '5.00')).toBe('0.00')
  })
})

describe('formatMoneyCode', () => {
  it('formats with the currency code and a regular space', () => {
    expect(formatMoneyCode('1234.5', 'USD')).toBe('USD 1,234.50')
    expect(formatMoneyCode('0', 'EUR')).toBe('EUR 0.00')
  })
})

describe('sumMoney', () => {
  it('adds exactly to two decimals', () => {
    expect(sumMoney(['0.10', '0.20'])).toBe('0.30')
    expect(sumMoney([])).toBe('0.00')
    expect(sumMoney(['-1.05', '2.00'])).toBe('0.95')
    expect(sumMoney(['1250.5', '0.5'])).toBe('1251.00')
  })
})
