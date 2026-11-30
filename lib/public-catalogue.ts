import { cache } from 'react'
import { canonicalCardSlug } from './catalogue-routes'
import { getAllCards } from './supabase'
import { CARD_ISSUER_COMPARISON } from './data/card-issuer-comparison'
import type { CreditCard } from './types'

export function buildPublicCatalogue(cards: CreditCard[]): CreditCard[] {
  const products = new Map<string, CreditCard>()
  for (const card of cards) {
    if (card.active === false || !card.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(card.slug)) continue
    const slug = canonicalCardSlug(card.slug)
    if (!products.has(slug) || (slug === card.slug && products.get(slug)?.slug !== slug)) products.set(slug, card)
  }
  for (const terms of CARD_ISSUER_COMPARISON) {
    const existing = products.get(terms.slug)
    products.set(terms.slug, {
      id: terms.slug,
      bank: terms.slug === 'axis-magnus' ? 'Axis' : 'HDFC',
      category: ['travel'],
      tier: 'premium',
      reward_currency: terms.slug === 'axis-magnus' ? 'edge' : 'reward-points',
      base_reward_rate: 0,
      category_rewards: [],
      redemption_options: [],
      color: '#142950',
      best_for: '',
      active: true,
      ...existing,
      slug: terms.slug,
      name: terms.name,
      annual_fee_inr: terms.annualFeeInr,
      joining_fee_inr: terms.joiningFeeInr,
      fee_waiver_spend_inr: terms.annualFeeWaiverSpendInr,
      forex_markup_percent: terms.forexMarkupPercent,
      last_verified: terms.lastVerified,
      highlights: [...terms.conditions],
    })
  }
  return [...products.entries()].map(([slug, card]) => ({ ...card, slug }))
}

export const getPublicCatalogue = cache(async () => buildPublicCatalogue(await getAllCards()))

export function findPublicCard(cards: readonly CreditCard[], id: string): CreditCard | undefined {
  const slug = canonicalCardSlug(id)
  return cards.find(card => card.slug === slug) ?? cards.find(card => card.id === id)
}
