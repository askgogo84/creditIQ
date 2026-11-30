import { describe, expect, it } from 'vitest'
import { actionInput, formatRewardRupees, indiaToday, rewardCalendarEvent, rewardUrgency } from './rewards-workspace'
import { rankCashback, type CashbackBudget } from './rewards-cashback'

const day = '2026-12-01'
const bill = { kind: 'bill', label: 'SBI statement', due_date: day, amount: null, target: null } as const
const budget: CashbackBudget = { online: 0, store: 0, amazon: 0, flipkart: 0, myntra: 0, cleartrip: 0 }

describe('rewards workspace', () => {
  it('accepts optional bill amounts and requires both amounts for spend targets', () => {
    expect(actionInput.safeParse(bill).success).toBe(true)
    expect(actionInput.safeParse({ ...bill, target: 1000 }).success).toBe(false)
    expect(actionInput.safeParse({ ...bill, kind: 'waiver', target: 1000 }).success).toBe(false)
    expect(actionInput.safeParse({ ...bill, kind: 'waiver', amount: 300, target: 1000 }).success).toBe(true)
  })

  it('rejects invalid dates, non-integer amounts and pasted account/card numbers', () => {
    expect(actionInput.safeParse({ ...bill, due_date: '2026-02-30' }).success).toBe(false)
    expect(actionInput.safeParse({ ...bill, amount: 100.5 }).success).toBe(false)
    expect(actionInput.safeParse({ ...bill, label: 'Example 1111-2222 3333-4444' }).success).toBe(false)
  })

  it('uses Indian calendar dates at the UTC day boundary', () => {
    const now = indiaToday(new Date('2026-11-30T18:35:00Z'))
    expect(now).toBe(day)
    expect(rewardUrgency(day, now, 'bill')).toBe('Today')
    expect(rewardUrgency('2026-11-30', now, 'expiry')).toBe('Recorded expiry passed')
  })

  it('exports an all-day calendar event with escaped and folded labels', () => {
    const label = 'Statement, renewal; ' + '₹'.repeat(40)
    const event = rewardCalendarEvent({ ...bill, label, id: 'test' }, new Date('2026-11-30T12:14:10Z'))
    expect(event).toContain('DTSTART;VALUE=DATE:20261201\r\n')
    expect(event).toContain('DTSTAMP:20261130T121410Z\r\n')
    expect(event).toContain('Statement\\, renewal\\;')
    expect(event.split('\r\n').every(line => Buffer.byteLength(line) <= 75)).toBe(true)
  })
})

describe('cashback with issuer caps', () => {
  it('shares SBI online caps across channels and applies the separate offline cap', () => {
    const sbi = rankCashback({ ...budget, online: 40_000, amazon: 40_000, store: 300_000 }, true, 1000, ['SBI Cashback'])
    expect(sbi).toHaveLength(1)
    expect(sbi[0].gross).toBe(48_000)
    expect(sbi[0].net).toBe(47_001)
  })

  it('applies separate Axis quarterly caps for Flipkart, Cleartrip and Myntra', () => {
    const axis = rankCashback({ ...budget, flipkart: 30_000, cleartrip: 25_000, myntra: 50_000 }, false, 500,
      ['Flipkart Axis Bank Credit Card'])
    expect(axis[0].lines.map(line => line.value)).toEqual([16_000, 15_000, 16_000, 0])
    expect(axis[0].net).toBe(46_500)
  })

  it('shows the correct Prime rate, filters fees and distinguishes payout currency', () => {
    const spend = { ...budget, amazon: 10_000, store: 1_000 }
    const [prime] = rankCashback(spend, true, 0)
    expect(prime).toMatchObject({ slug: 'icici-amazon-pay', gross: 6120, currency: 'Amazon Pay balance' })
    expect(rankCashback(spend, false, 0)[0].gross).toBe(3720)
    expect(rankCashback(spend, true, 1000, ['Axis Magnus Burgundy', 'My cashback card'])).toEqual([])
    expect(rankCashback({ ...budget, online: -1 }, false, 1000)).toEqual([])
  })

  it('keeps negative net value negative after renewal fees', () => {
    expect(formatRewardRupees(rankCashback({ ...budget, store: 100 }, false, 1000, ['SBI Cashback'])[0].net)).toBe('-₹987')
  })
})
