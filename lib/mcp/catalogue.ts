
import { createClient } from '@supabase/supabase-js'
import { SEED_CARDS } from '@/lib/data/seed-cards'
import { canonicalCardSlug, uniqueCatalogueRoutes } from '@/lib/catalogue-routes'
import { CARD_ISSUER_COMPARISON } from '@/lib/data/card-issuer-comparison'
import { CARD_ISSUER_TRAVEL_TERMS } from '@/lib/data/card-issuer-travel-terms'
import type { CreditCard } from '@/lib/types'

export type Catalogue = { cards: CreditCard[]; source: 'live_catalogue' | 'curated_snapshot' }

/**
 * The live table holds duplicate rows: the same slug twice, and declared aliases
 * (hdfc-infinia-metal) alongside their canonical row (hdfc-infinia). The website
 * already collapses both; the connector did not, so one public search returned
 * two Infinias with different data. Apply the site's own policy here: drop an
 * alias row only when its declared canonical row is present (an alias that stands
 * alone is kept — it is the only record of that card), then keep the first row
 * per slug. No identities are guessed: only declared mappings are followed — the site's
 * CARD_ALIASES, plus the catalogueAliases each issuer snapshot declares for its card
 * (e.g. icici-emeralde-private-metal is the same product as icici-emeralde).
 */
const snapshotAliases = new Map<string, string>(
  [...CARD_ISSUER_COMPARISON, ...CARD_ISSUER_TRAVEL_TERMS].flatMap(entry =>
    (entry.catalogueAliases as readonly string[]).map(alias => [alias, entry.slug] as [string, string])))

function canonicalSlug(slug: string) {
  const site = canonicalCardSlug(slug)
  return site !== slug ? site : snapshotAliases.get(slug) ?? slug
}

export function dedupeLiveCatalogue(cards: CreditCard[]): CreditCard[] {
  const slugs = new Set(cards.map(card => card.slug))
  return uniqueCatalogueRoutes(cards.filter(card => {
    if (typeof card?.slug !== 'string') return true
    const canonical = canonicalSlug(card.slug)
    return canonical === card.slug || !slugs.has(canonical)
  }))
}

const columns = 'id,slug,name,bank,category,tier,joining_fee_inr,annual_fee_inr,fee_waiver_spend_inr,reward_currency,base_reward_rate,category_rewards,lounges,forex_markup_percent,redemption_options,devaluations,best_for,highlights,welcome_benefit_description,last_verified,active'

const cache = { until: 0, read: undefined as Promise<Catalogue> | undefined }

async function readCatalogue(): Promise<Catalogue> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (url && key) {
    try {
      const client = createClient(url, key, { auth: { persistSession: false } })
      const { data, error } = await client.from('cards').select(columns).eq('active', true)
        .order('slug').order('id').limit(1000).abortSignal(AbortSignal.timeout(2500))
      if (!error && data?.length) {
        return { cards: dedupeLiveCatalogue(data as unknown as CreditCard[]), source: 'live_catalogue' }
      }
    } catch {
      // The existing curated catalogue is a dated fallback.
    }
  }
  return { cards: uniqueCatalogueRoutes(SEED_CARDS.filter(card => card.active !== false)), source: 'curated_snapshot' }
}

export function loadPublicCatalogue(): Promise<Catalogue> {
  if (cache.read && cache.until > Date.now()) return cache.read
  cache.until = Date.now() + 300_000
  const read = readCatalogue()
  cache.read = read
  void read.then(result => {
    if (result.source === 'curated_snapshot' && cache.read === read) cache.until = Date.now() + 30_000
  })
  return read
}
