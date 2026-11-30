import { describe, expect, it } from 'vitest'
import { expertReply, newReview } from './rewards-expert'
import { monthCashbackBudget, parseSpendCsv, spendCsvMaxBytes } from './rewards-spend-import'

describe('transaction CSV review', () => {
  const header = 'date,amount,category\n'

  it('groups spend by month, keeps exact paise and excludes refunds and unsupported spend from the estimate', () => {
    const [december, november] = parseSpendCsv('\uFEFF' + header + [
      '2026-11-30,1500.50,online',
      '"2026-12-01","102.49","online"',
      '2026-12-02,-0.50,online',
      '2026-12-04,-42,amazon',
      '2026-12-05,5000,excluded',
    ].join('\n'))
    expect(december.month).toBe('2026-12')
    expect(december.count).toBe(4)
    expect(december.paise.online).toBe(10_199)
    expect(december.paise.excluded).toBe(500_000)
    expect(monthCashbackBudget(december)).toEqual({
      online: 101, store: 0, amazon: 0, flipkart: 0, myntra: 0, cleartrip: 0,
    })
    expect(november.paise.online).toBe(150_050)
  })

  it.each([
    ['date,amount,category,card_number\n2026-11-01,20,online,9999', /exactly these columns/],
    [header + '2026-02-29,20,online', /date and category on row 2/],
    [header + '2026-11-01,20,transaction_note', /date and category on row 2/],
    [header + '2026-11-01,=1+1,online', /plain rupee amount/],
    [header + '2026-11-01,1.001,online', /plain rupee amount/],
    [header, /between 1 and 5,000/],
    [header + '2026-11-01,20,online\n'.repeat(5001), /between 1 and 5,000/],
    [header + ' '.repeat(spendCsvMaxBytes), /under 250 KB/],
  ])('rejects unsupported, invalid or oversized input %#', (csv, reason) => {
    expect(() => parseSpendCsv(csv)).toThrow(reason)
  })
})

describe('staffed rewards reviews', () => {
  it('only accepts the chosen topic and bounded public catalogue slugs', () => {
    expect(newReview.parse({ topic: 'portfolio' })).toEqual({ topic: 'portfolio', cards: [] })
    expect(newReview.safeParse({ topic: 'portfolio', cards: ['hdfc-infinia'] }).success).toBe(true)
    expect(newReview.safeParse({ topic: 'portfolio', cards: ['user@example.test'] }).success).toBe(false)
    expect(newReview.safeParse({ topic: 'portfolio', cards: Array(5).fill('hdfc-infinia') }).success).toBe(false)
    expect(newReview.safeParse({ topic: 'portfolio', user_id: 'another-user' }).success).toBe(false)
  })

  it('requires a real reply and rejects extra fields', () => {
    const id = '44444444-4444-4444-8444-444444444444'
    expect(expertReply.parse({ id, response: '  Read the issuer terms.  ' }).response).toBe('Read the issuer terms.')
    expect(expertReply.safeParse({ id, response: '   ' }).success).toBe(false)
    expect(expertReply.safeParse({ id, response: 'a'.repeat(2001) }).success).toBe(false)
    expect(expertReply.safeParse({ id, response: 'Valid reply', status: 'requested' }).success).toBe(false)
  })
})
