import { describe, expect, it } from 'vitest'
import { CARD_ISSUER_TRAVEL_TERMS } from './card-issuer-travel-terms'
import { CARD_ISSUER_COMPARISON } from './card-issuer-comparison'
import { SEED_CARDS } from './seed-cards'

// Sources that may help FIND an issuer page but must never be the source of a stored number.
const AGGREGATORS = /paisabazaar|bankbazaar|cardinsider|technofino|cardexpert|cardexpress|livefromalounge|reddit|youtube|book1a|upstox|tradebrains/i

describe('issuer-verified travel terms', () => {
  it('keys every entry to a real catalogue slug, once', () => {
    // A slug that matches nothing is silently invisible at runtime. These rows exist only in the
    // live Supabase catalogue, not in SEED_CARDS; each was confirmed through the live connector
    // (search_credit_cards) on 2026-12-16. Add to this list only after the same check.
    const liveOnlyConfirmed = ['hdfc-diners-privilege', 'axis-reserve', 'au-zenith-plus']
    const known = new Set([...SEED_CARDS.map(card => card.slug), ...liveOnlyConfirmed])
    const slugs = CARD_ISSUER_TRAVEL_TERMS.map(entry => entry.slug)
    expect(slugs.filter(slug => !known.has(slug))).toEqual([])
    expect(new Set(slugs).size).toBe(slugs.length)
    // Infinia and standard Magnus are owned by card-issuer-comparison.ts; never two sources for one card.
    const comparisonSlugs = new Set<string>(CARD_ISSUER_COMPARISON.map(entry => entry.slug))
    expect(slugs.filter(slug => comparisonSlugs.has(slug))).toEqual([])
  })

  it('never records a value for a field it says it could not confirm', () => {
    const field = { annual_fee_inr: 'annualFeeInr', joining_fee_inr: 'joiningFeeInr',
      fee_waiver_spend_inr: 'annualFeeWaiverSpendInr', forex_markup_percent: 'forexMarkupPercent' } as const
    for (const entry of CARD_ISSUER_TRAVEL_TERMS) {
      for (const unverified of entry.unverifiedFields) expect([entry.slug, entry[field[unverified]]]).toEqual([entry.slug, null])
    }
  })

  it('cites only https issuer sources, never an aggregator, with a real check date', () => {
    for (const entry of CARD_ISSUER_TRAVEL_TERMS) {
      expect(entry.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(Number.isNaN(Date.parse(entry.lastVerified))).toBe(false)
      const urls = [entry.issuerProductUrl, ...entry.issuerSourceUrls, ...(entry.lounges ?? []).map(lounge => lounge.sourceUrl)]
      expect(urls.length).toBeGreaterThan(1)
      for (const url of urls) {
        expect(url.startsWith('https://'), `${entry.slug}: ${url}`).toBe(true)
        expect(AGGREGATORS.test(url), `${entry.slug}: ${url}`).toBe(false)
      }
    }
  })

  it('keeps forex and fees in plausible issuer ranges', () => {
    for (const entry of CARD_ISSUER_TRAVEL_TERMS) {
      if (entry.forexMarkupPercent !== null) expect(entry.forexMarkupPercent).toBeGreaterThanOrEqual(0)
      if (entry.forexMarkupPercent !== null) expect(entry.forexMarkupPercent).toBeLessThanOrEqual(4)
      for (const fee of [entry.annualFeeInr, entry.joiningFeeInr]) if (fee !== null) expect(fee).toBeLessThan(100000)
    }
  })
})
