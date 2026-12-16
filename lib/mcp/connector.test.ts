
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { SEED_CARDS } from '@/lib/data/seed-cards'
import { allowedOrigin, connectorEnabled, rateGate } from './guard'
import { linkedUser, oauthConfig, walletScope } from './auth'
import { createPublicServer } from './server'
import { catalogueTools, walletComparison, type Context } from './tools'
import { dedupeLiveCatalogue } from './catalogue'

const ctx: Context = { cards: SEED_CARDS, channel: 'claude', source: 'curated_snapshot', today: '2026-11-29' }
const budget = { monthlySpendInr: 50_000, spending: { groceries: 15000, dining: 5000, travel: 10000 } }

afterEach(() => vi.unstubAllEnvs())

describe('public CreditIQ catalogue', () => {
  it('ranks an exact card name or slug above matches on issuer and category', () => {
    const exact = SEED_CARDS.find(card => card.slug === 'sbi-cashback')!
    const partial = { ...exact, slug: 'other-sbi-card', name: 'Other SBI Card', category: ['cashback' as const] }
    expect(catalogueTools.search_credit_cards.run({ query: 'SBI Cashback', limit: 1 }, { ...ctx, cards: [partial, exact] })).toMatchObject({
      status: 'ok', cards: [{ slug: 'sbi-cashback' }],
    })
  })

  it('shortlists for monthly spending without assuming approval', () => {
    const result = catalogueTools.recommend_credit_cards.run({ budget, limit: 5 }, ctx)
    expect(result).toMatchObject({ status: 'ok', cards: expect.arrayContaining([expect.objectContaining({ estimate: expect.any(Object) })]) })
  })

  it('uses official standard Magnus terms without substituting the Burgundy variant', () => {
    const missing = catalogueTools.compare_credit_cards.run({ cards: ['HDFC Infinia', 'Axis Magnus'] }, ctx)
    expect(missing).toMatchObject({ status: 'ok', cards: [{ slug: 'hdfc-infinia' }, { slug: 'axis-magnus', annualFeeInr: 12500, evidenceType: 'issuer_published_snapshot' }] })
    const result = catalogueTools.compare_credit_cards.run({ cards: ['HDFC Infinia', 'axis-magnus-burgundy'] }, ctx)
    expect(result).toMatchObject({ status: 'ok', cards: [
      { slug: 'hdfc-infinia', creditIqUrl: expect.stringContaining('/card/hdfc-infinia?utm_source=claude') },
      { slug: 'axis-magnus-burgundy', creditIqUrl: expect.stringContaining('/card/axis-magnus-burgundy?utm_source=claude') },
    ] })
  })

  it('ignores legacy live records without route slugs', () => {
    const legacy = { ...SEED_CARDS[0], slug: null } as unknown as typeof SEED_CARDS[number]
    const mixed = { ...ctx, source: 'live_catalogue' as const, cards: [legacy, ...ctx.cards] }
    expect(catalogueTools.compare_credit_cards.run({ cards: ['HDFC Infinia', 'Axis Magnus'] }, mixed).status).toBe('ok')
  })

  it('uses issuer evidence when the live Infinia Metal slug resolves before the canonical slug', () => {
    const metal = { ...SEED_CARDS[0], slug: 'hdfc-infinia-metal', name: 'HDFC Bank Infinia Credit Card Metal Edition',
      fee_waiver_spend_inr: undefined, last_verified: undefined }
    const live = { ...ctx, source: 'live_catalogue' as const, cards: [metal, ...ctx.cards] }
    const result = catalogueTools.compare_credit_cards.run({ cards: ['HDFC Infinia Metal', 'Axis Magnus'] }, live)
    expect(result).toMatchObject({ status: 'ok', cards: [
      { slug: 'hdfc-infinia', annualFeeInr: 12500, annualFeeWaiverSpendInr: 1000000, lastVerified: '2026-11-29',
        evidenceType: 'issuer_published_snapshot', issuerSourceUrls: expect.arrayContaining([
          'https://www.hdfc.bank.in/credit-cards/services/fee-waiver-condition',
        ]) },
      { slug: 'axis-magnus', annualFeeWaiverSpendInr: 2500000, creditIqUrl: expect.stringContaining('/card/axis-magnus?') },
    ] })
    for (const card of ['hdfc-infinia', 'hdfc-infinia-metal', 'HDFC Infinia Metal']) {
      expect(catalogueTools.check_card_benefits.run({ card }, live)).toMatchObject({ cards: [
        { slug: 'hdfc-infinia', annualFeeWaiverSpendInr: 1000000, forexMarkupPercent: 2, lastVerified: '2026-11-29',
          issuerProductUrl: expect.stringContaining('hdfc.bank.in'), creditIqUrl: expect.stringContaining('/card/hdfc-infinia?') },
      ] })
    }
  })

  it('looks up standard Magnus independently and withholds disputed lounge limits', () => {
    for (const card of ['axis-magnus', 'Axis Magnus', 'standard Axis Magnus']) {
      expect(catalogueTools.check_card_benefits.run({ card }, ctx)).toMatchObject({ status: 'ok', cards: [
        { slug: 'axis-magnus', annualFeeInr: 12500, annualFeeWaiverSpendInr: 2500000, lounges: [],
          creditIqUrl: expect.stringContaining('/card/axis-magnus?') },
      ] })
    }
    expect(catalogueTools.check_card_benefits.run({ card: 'Axis Magnus for Burgundy' }, ctx)).toMatchObject({
      status: 'ok', cards: [{ slug: 'axis-magnus-burgundy' }],
    })
    expect(catalogueTools.check_lounge_access.run({ card: 'Axis Magnus', scope: 'international', limit: 5 }, ctx)).toMatchObject({
      status: 'insufficient_evidence', cards: [{ slug: 'axis-magnus', lounges: [] }],
    })
  })

  it('decodes live JSON fields and withholds a conflicting forex placeholder', () => {
    // A card with NO issuer snapshot: the live 0 is a placeholder, so it must read as unknown.
    const item = { ...SEED_CARDS.find(card => card.slug === 'hdfc-infinia')!,
      slug: 'fixture-premium-travel', name: 'Fixture Premium Travel',
      lounges: '[{"type":"international","network":"Priority Pass","visits_per_year":4}]',
      forex_markup_percent: 0 } as unknown as typeof SEED_CARDS[number]
    const data = { ...ctx, source: 'live_catalogue' as const, cards: [item] }
    expect(catalogueTools.find_travel_card.run({ internationalLoungeRequired: true, limit: 3 }, data)).toMatchObject({
      status: 'ok', cards: [{ forexMarkupPercent: null, lounges: [{ scope: 'international', visitsPerYear: 4 }] }],
    })
  })

  it('collapses duplicate live rows the way the website already does', () => {
    const infinia = SEED_CARDS.find(card => card.slug === 'hdfc-infinia')!
    const metal = { ...infinia, id: 'metal-row', slug: 'hdfc-infinia-metal', name: 'HDFC Bank Infinia Credit Card Metal Edition' }
    const twin = { ...infinia, id: 'second-row' }
    const loneAlias = { ...SEED_CARDS[1], id: 'alone', slug: 'amazon-pay-icici' }
    const kept = dedupeLiveCatalogue([infinia, metal, twin, loneAlias].map(card => ({ ...card })) as typeof SEED_CARDS)
    // the declared alias is dropped beside its canonical row; the same-slug twin is dropped;
    // an alias whose canonical row is absent is kept, because it is the only record of that card
    expect(kept.map(card => card.slug)).toEqual(['hdfc-infinia', 'amazon-pay-icici'])
    const live = { ...ctx, today: '2026-12-16', source: 'live_catalogue' as const, cards: kept }
    expect(catalogueTools.search_credit_cards.run({ query: 'infinia', limit: 5 }, live)).toMatchObject({
      cards: [{ slug: 'hdfc-infinia' }],
    })
    expect((catalogueTools.search_credit_cards.run({ query: 'infinia', limit: 5 }, live).cards as unknown[]).length).toBe(1)

    // an alias declared by an issuer snapshot collapses too: one Emeralde, carrying the verified terms
    const emeralde = SEED_CARDS.find(card => card.slug === 'icici-emeralde')!
    const pmTwin = { ...emeralde, id: 'pm-row', slug: 'icici-emeralde-private-metal', name: 'ICICI Bank Emeralde Private Metal Credit Card' }
    const both = dedupeLiveCatalogue([emeralde, pmTwin] as typeof SEED_CARDS)
    expect(both.map(card => card.slug)).toEqual(['icici-emeralde'])
    expect(catalogueTools.search_credit_cards.run({ query: 'emeralde', limit: 5 }, { ...live, cards: both })).toMatchObject({
      cards: [{ slug: 'icici-emeralde', forexMarkupPercent: 2, annualFeeInr: 12499, evidenceType: 'issuer_published_snapshot' }],
    })
  })

  it('answers the travel query that returned nothing on 16 Dec 2026', () => {
    // Live connector, 16 Dec 2026: international lounge + forex <= 2% returned
    // insufficient_evidence with zero cards, because every premium card's forex was null.
    const live = { ...ctx, today: '2026-12-16', source: 'live_catalogue' as const,
      cards: SEED_CARDS.map(card => ({ ...card, last_verified: '2026-06-01' })) }
    const result = catalogueTools.find_travel_card.run({ internationalLoungeRequired: true, maxForexMarkupPercent: 2, limit: 8 }, live)
    expect(result.status).toBe('ok')
    const cards = result.cards as { slug: string; forexMarkupPercent: number; freshness: string; lounges: unknown[] }[]
    expect(cards.length).toBeGreaterThan(3)
    for (const card of cards) {
      expect(card.forexMarkupPercent).toBeLessThanOrEqual(2)
      expect(card.lounges.length).toBeGreaterThan(0)
    }
    // verified evidence ranks ahead of the stale catalogue
    expect(cards[0].freshness).toBe('dated')
  })

  it('corrects the catalogue where the issuer disagrees, and withholds what it could not confirm', () => {
    const live = { ...ctx, today: '2026-12-16', source: 'live_catalogue' as const }
    const one = (card: string) => (catalogueTools.check_card_benefits.run({ card }, live).cards as Record<string, unknown>[])[0]
    // the connector told users this ₹30,000 card was free
    expect(one('axis-magnus-burgundy')).toMatchObject({ annualFeeInr: 30000, annualFeeWaiverSpendInr: 3000000,
      forexMarkupPercent: 2, evidenceType: 'issuer_published_snapshot', freshness: 'dated' })
    // catalogue said 1.8%; IndusInd's MITC rate for cards not named individually is 3.5%
    expect(one('indusind-pinnacle')).toMatchObject({ forexMarkupPercent: 3.5, annualFeeInr: 0,
      joiningFeeInr: null, disputedOrUnverifiedFields: expect.arrayContaining(['joining_fee_inr']),
      lounges: [{ scope: 'international', network: 'Priority Pass', visitsPerQuarter: 1 }] })
    // IDFC's own pages say both 0% and 1.5%: unknown, and never back-filled from the catalogue
    expect(one('idfc-first-wealth')).toMatchObject({ forexMarkupPercent: null,
      disputedOrUnverifiedFields: expect.arrayContaining(['forex_markup_percent']) })
  })

  it('retires a card the issuer has discontinued', () => {
    const live = { ...ctx, today: '2026-12-16', source: 'live_catalogue' as const }
    const found = catalogueTools.search_credit_cards.run({ query: 'vistara', limit: 8 }, live).cards as { slug: string }[]
    expect(found.map(card => card.slug)).not.toContain('axis-vistara-infinite')
    const travel = catalogueTools.find_travel_card.run({ internationalLoungeRequired: false, limit: 8 }, live).cards as { slug: string }[]
    expect(travel.map(card => card.slug)).not.toContain('axis-vistara-infinite')
    // a direct lookup still answers, and says so
    expect(catalogueTools.check_card_benefits.run({ card: 'axis-vistara-infinite' }, live)).toMatchObject({
      cards: [{ slug: 'axis-vistara-infinite', status: 'legacy_or_inactive',
        conditions: expect.arrayContaining([expect.stringContaining('DISCONTINUED')]) }],
    })
  })

  it('lets a dated issuer snapshot outrank a stale live row in every tool, not only compare', () => {
    // The live failure this guards: Infinia was verified against HDFC (2% forex), yet
    // search and find_travel_card returned the stale row with forex "disputed" -> null,
    // so a 2%-forex query found nothing.
    const stale = { ...SEED_CARDS.find(card => card.slug === 'hdfc-infinia')!,
      forex_markup_percent: 0, last_verified: '2026-06-01' } as unknown as typeof SEED_CARDS[number]
    const live = { ...ctx, today: '2026-12-16', source: 'live_catalogue' as const, cards: [stale] }
    const verified = { slug: 'hdfc-infinia', forexMarkupPercent: 2, freshness: 'dated', lastVerified: '2026-11-29',
      evidenceType: 'issuer_published_snapshot', disputedOrUnverifiedFields: [] }
    expect(catalogueTools.search_credit_cards.run({ query: 'infinia', limit: 3 }, live)).toMatchObject({ cards: [verified] })
    expect(catalogueTools.find_travel_card.run({ maxForexMarkupPercent: 2, internationalLoungeRequired: false, limit: 3 }, live)).toMatchObject({
      status: 'ok', cards: [verified],
    })
    // ...and the snapshot only counts while it is dated. Past 180 days it stops outranking anything.
    const later = { ...live, today: '2027-06-30' }
    expect(catalogueTools.search_credit_cards.run({ query: 'infinia', limit: 3 }, later)).toMatchObject({
      cards: [{ slug: 'hdfc-infinia', freshness: 'stale', evidenceType: 'creditiq_catalogue' }],
    })
  })

  it('finds international lounges and travel cards without claiming live admission', () => {
    expect(catalogueTools.check_lounge_access.run({ scope: 'international', limit: 3 }, ctx)).toMatchObject({
      cards: [{ lounges: expect.arrayContaining([expect.objectContaining({ scope: 'international', issuerConfirmationRequired: true })]) },
        expect.anything(), expect.anything()],
    })
    expect(catalogueTools.find_travel_card.run({ internationalLoungeRequired: true, limit: 3 }, ctx).status).toBe('ok')
  })

  it('calculates explicitly allocated grocery, dining and travel without default mix double counting', () => {
    const card = { ...SEED_CARDS[0], slug: 'fixture-cashback', name: 'Fixture cashback', reward_currency: 'cashback' as const,
      base_reward_rate: 1, annual_fee_inr: 0, joining_fee_inr: 0, last_verified: '2026-11-15',
      category_rewards: [{ category: 'grocery', unit: 'percent' as const, rate: 4, cap_inr_monthly: 500 },
        { category: 'dining', unit: 'percent' as const, rate: 3 }, { category: 'travel', unit: 'percent' as const, rate: 2 }] }
    const result = catalogueTools.calculate_rewards.run({ card: card.slug, budget }, { ...ctx, cards: [card] })
    expect(result).toMatchObject({ cards: [{ estimate: { monthlyRewardsInr: 1050, grossAnnualRewardsInr: 12600 } }] })
  })

  it('keeps cash, catalogue/vouchers and airline transfer evidence distinct', () => {
    const result = catalogueTools.optimize_redemption.run({ card: 'hdfc-infinia', points: 10000 }, ctx)
    expect(result).toMatchObject({
      values: expect.arrayContaining([expect.objectContaining({ channel: 'cashback' }), expect.objectContaining({ channel: 'catalogue' })]),
      transfers: expect.arrayContaining([expect.objectContaining({ partner: expect.any(String) })]),
    })
  })

  it('surfaces effective dates, stale catalogue, conflicting and missing fields', () => {
    const card = { ...SEED_CARDS[0], slug: 'idfc-first-swyp', name: 'IDFC First Swyp', last_verified: '2026-02-01',
      devaluations: [{ date: '2026-07-01', category: 'lounge' as const, impact: 'high' as const,
        description: '<script>untrusted</script>', source_url: 'javascript:void(0)' }] }
    const result = catalogueTools.check_card_benefits.run({ card: card.slug }, { ...ctx, cards: [card] })
    expect(result).toMatchObject({ cards: [{ annualFeeInr: null, freshness: 'stale', disputedOrUnverifiedFields: expect.arrayContaining(['base_reward_rate']) }],
      changes: [{ effectiveDate: '2026-07-01', state: 'historical_change', sourceUrl: null }] })
    expect(JSON.stringify(result)).not.toContain('<script>')
  })

  it('rejects unknown cards, card numbers, injected markup, identifiers and impossible budgets', () => {
    expect(catalogueTools.calculate_rewards.run({ card: 'Nonexistent Issuer Black', budget }, ctx)).toMatchObject({ status: 'not_found' })
    expect(catalogueTools.search_credit_cards.schema.safeParse({ query: '4111 1111 1111 1111' }).success).toBe(false)
    expect(catalogueTools.search_credit_cards.schema.safeParse({ query: '<script>alert(1)</script>' }).success).toBe(false)
    expect(walletComparison.schema.safeParse({ budget, consentToReadSavedCardProducts: true, userId: 'another-user' }).success).toBe(false)
    expect(catalogueTools.calculate_rewards.schema.safeParse({ card: 'sbi-cashback', budget: { monthlySpendInr: 100, spending: { dining: 101 } } }).success).toBe(false)
  })

  it('never prints stored personal labels that do not map to public products', () => {
    const result = walletComparison.run({ budget, consentToReadSavedCardProducts: true }, ctx, ['SBI Cashback', 'Unknown personal label'])
    expect(result).toMatchObject({ cards: [expect.objectContaining({ slug: 'sbi-cashback' })] })
    expect(JSON.stringify(result)).not.toContain('Unknown personal label')
  })

  it('negotiates with an MCP client and returns a safe degraded result during an outage', async () => {
    const server = createPublicServer('chatgpt', async () => { throw new Error('private details') })
    const client = new Client({ name: 'test', version: '0.1.0' })
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    await server.connect(serverTransport)
    await client.connect(clientTransport)
    try {
      const list = await client.listTools()
      expect(list.tools).toHaveLength(8)
      expect(JSON.stringify(list.tools.map(tool => tool.inputSchema))).not.toContain('\\p{')
      expect(list.tools.every(tool => tool.annotations?.readOnlyHint && !tool.annotations.destructiveHint)).toBe(true)
      const widget = await client.readResource({ uri: 'ui://creditiq/card-results.html' })
      expect(widget.contents[0].mimeType).toBe('text/html;profile=mcp-app')
      const call = await client.callTool({ name: 'search_credit_cards', arguments: { query: 'HDFC' } })
      expect(call.isError).toBe(true)
      expect(JSON.stringify(call)).not.toContain('private details')
    } finally {
      await client.close()
      await server.close()
    }
  })
})

describe('connector request protection', () => {
  it('checks browser origins and keeps production disabled by default', () => {
    expect(allowedOrigin(new Request('https://www.creditiq.app/mcp'), 'mcp')).toBe(true)
    expect(allowedOrigin(new Request('https://www.creditiq.app/mcp', { headers: { Origin: 'https://example.invalid' } }), 'mcp')).toBe(false)
    vi.stubEnv('VERCEL_ENV', 'production')
    vi.stubEnv('CREDITIQ_MCP_ENABLED', '')
    expect(connectorEnabled()).toBe(false)
  })

  it('bounds local request bursts and fails closed on Vercel if protection is unavailable', async () => {
    vi.stubEnv('VERCEL', '')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '')
    const request = new Request('https://www.creditiq.app/mcp')
    const check = () => rateGate(request as Parameters<typeof rateGate>[0], 'mcp')
    for (let i = 0; i < 120; i++) expect(await check()).toBe('allowed')
    expect(await check()).toBe('limited')
    vi.stubEnv('VERCEL', '1')
    expect(await check()).toBe('unavailable')
  })

  it('requires issuer, resource, active, non-expired, scope-bound grant before deriving ownership', async () => {
    const endpoint = new URL('https://www.creditiq.app/mcp/claude')
    vi.stubEnv('CREDITIQ_MCP_PERSONAL_TOOLS', 'true')
    vi.stubEnv('CREDITIQ_MCP_OAUTH_BASE_URL', endpoint.origin)
    vi.stubEnv('CREDITIQ_MCP_OAUTH_ISSUER', 'https://auth.example.test')
    vi.stubEnv('CREDITIQ_MCP_OAUTH_INTROSPECTION_URL', 'https://auth.example.test/introspect')
    vi.stubEnv('CREDITIQ_MCP_OAUTH_INTROSPECTION_CLIENT_ID', 'fixture')
    vi.stubEnv('CREDITIQ_MCP_OAUTH_INTROSPECTION_CLIENT_SECRET', 'fixture-secret')
    const config = oauthConfig(endpoint)!
    const sub = '8e3f2334-5850-4eee-85d2-7260aa344f63'
    const valid = { active: true, iss: config.issuer, aud: endpoint.href, sub, client_id: 'registered-client', scope: walletScope, exp: Math.floor(Date.now() / 1000) + 600 }
    const token = 'Bearer opaque-demo-token'
    const pretend = (claims: unknown) => vi.fn(async () => Response.json(claims))
    expect(await linkedUser(token, config, pretend(valid))).toBe(sub)
    for (const override of [{ active: false }, { aud: 'https://example.test' }, { iss: 'https://evil.test' },
      { scope: 'email' }, { exp: 1 }, { sub: 'spoofed' }]) {
      expect(await linkedUser(token, config, pretend({ ...valid, ...override }))).toBeNull()
    }
    const request = pretend(valid)
    expect(await linkedUser(null, config, request)).toBeNull()
    expect(request).not.toHaveBeenCalled()
  })
})
