const CARD_ALIASES: Record<string, string> = {
  'hdfc-infinia-metal': 'hdfc-infinia',
  'amazon-pay-icici': 'icici-amazon-pay',
  'axis-ace-credit-card': 'axis-ace',
  'flipkart-axis-bank-credit-card': 'axis-flipkart',
}

export function canonicalCardSlug(slug: string): string {
  return Object.hasOwn(CARD_ALIASES, slug) ? CARD_ALIASES[slug] : slug
}

export function matchesCatalogueQuery(card: { name: string; bank: string; slug: string }, query: string): boolean {
  const words = (value: string) => value.toLowerCase().match(/[a-z0-9]+/g) ?? []
  const haystack = words([card.name, card.bank, card.slug].join(' ')).join(' ')
  return words(query).every(term => haystack.includes(term))
}

export function compareHref(slugs: readonly string[]): string {
  return slugs.length ? '/compare?' + new URLSearchParams({ cards: slugs.join(',') }) : '/compare'
}

/** Duplicate DB rows must not create duplicate React keys for the same detail route.
 * Keep the first row in the existing order; do not merge terms or guess identities
 * across different slugs (which may represent distinct card variants).
 */
export function uniqueCatalogueRoutes<T extends { slug?: string; id?: string }>(cards: T[]): T[] {
  const seen = new Set<string>()
  return cards.filter(card => {
    const route = String(card.slug || card.id || '').trim()
    if (!route || seen.has(route)) return false
    seen.add(route)
    return true
  })
}
