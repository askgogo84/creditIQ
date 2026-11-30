'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { compareHref, matchesCatalogueQuery, uniqueCatalogueRoutes } from '@/lib/catalogue-routes';
import { useCompare } from '@/lib/store';
import type { CreditCard } from '@/lib/types';
import { CardTile, type TileCard } from '@/components/design/CardTile';
import { type CardVariant } from '@/components/design/CreditCard3D';
import { isFieldUnknown } from '@/lib/data/unverified-cards';

// Category tags that assert "this card has no annual fee". Suppressed when the
// card's annual_fee_inr is an unknown placeholder — a "--" fee and a "No Annual
// Fee" pill can't both be true (the pill often rides in on the Supabase row's
// category array, which we can't edit here).
const FEE_FREE_TAGS = new Set(['no-annual-fee', 'zero-fee', 'no-fee', 'lifetime-free', 'free']);

const VARIANT_ROTATION: CardVariant[] = ['obsidian', 'navy', 'plum', 'gold', 'iris', 'mint'];
type CatalogueTile = Pick<CreditCard, 'id' | 'slug' | 'name'> &
  Partial<Pick<CreditCard, 'tier' | 'highlights' | 'annual_fee_inr' | 'forex_markup_percent' | 'best_for' | 'color'>> &
  { bank: string; category?: string[]; network?: string };

function tagline(tier?: string) {
  switch (tier) {
    case 'ultra-premium': return 'Ultra Premium';
    case 'super-premium': return 'Super Premium';
    case 'premium': return 'Premium';
    case 'mid': return 'Mid Tier';
    default: return 'Entry Level';
  }
}

function toTileCard(c: CatalogueTile, idx: number): TileCard {
  const highlights = Array.isArray(c.highlights) ? c.highlights : [];
  const category = Array.isArray(c.category) ? c.category : [];
  const slug = c.slug || c.id;
  // Drop "no fee" pills when the fee is an unknown placeholder (see FEE_FREE_TAGS).
  const tagSource = isFieldUnknown(slug, 'annual_fee_inr')
    ? category.filter((t: string) => !FEE_FREE_TAGS.has(t))
    : category;
  return {
    slug,
    name: c.name,
    bank: c.bank,
    tier: tagline(c.tier),
    fee: c.annual_fee_inr ?? null,
    // The IQ score is NEVER computed — there is no scoring function; every stored
    // value is a seeded default (70/60) or an unverified scrape (0 of 51 cards carry
    // a real score; see lib/scripts/seed-supabase-cards.ts:38). We never present a
    // fabricated number as a computed assessment → null renders "--/100", like the
    // hand-set rating's "--" fallback. Restore a real value only if/when iq_score is
    // actually computed.
    iqScore: null,
    tags: tagSource.slice(0, 2).map((t: string) => t.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())),
    tagline: highlights[0] || c.best_for || '',
    variant: VARIANT_ROTATION[idx % VARIANT_ROTATION.length],
    color: c.color,
    network: c.network?.toUpperCase() ?? '',
  };
};

const CATEGORIES = [
  { key: 'all', label: 'All cards' },
  { key: 'travel', label: 'International Travel' },
  { key: 'domestic', label: 'Domestic Travel' },
  { key: 'forex', label: 'Forex 0%' },
  { key: 'lounge', label: 'Lounge Access' },
  { key: 'cashback', label: 'Cashback' },
  { key: 'shopping', label: 'Online Shopping' },
  { key: 'fuel', label: 'Fuel' },
  { key: 'dining', label: 'Dining' },
  { key: 'no-annual-fee', label: 'Lifetime Free' },
  { key: 'business', label: 'Business' },
  { key: 'metal', label: 'Metal' },
  { key: 'premium', label: 'Premium' },
  { key: 'entry', label: 'Entry level' },
];

function matchCategory(card: CatalogueTile, key: string): boolean {
  if (key === 'all') return true;
  const cat = Array.isArray(card.category) ? card.category : [];
  const highlights = Array.isArray(card.highlights) ? card.highlights.join(' ').toLowerCase() : '';
  if (key === 'travel') return cat.includes('travel') || cat.includes('airline') || cat.includes('hotel');
  if (key === 'domestic') return cat.includes('travel') && !cat.includes('international');
  if (key === 'forex') return card.forex_markup_percent === 0 && !isFieldUnknown(card.slug, 'forex_markup_percent');
  if (key === 'lounge') return cat.includes('lounge') || highlights.includes('lounge');
  if (key === 'no-annual-fee') return card.annual_fee_inr === 0 && !isFieldUnknown(card.slug, 'annual_fee_inr');
  if (key === 'premium') return ['premium', 'super-premium', 'invite-only'].includes(card.tier ?? '');
  if (key === 'entry') return card.tier === 'entry';
  return cat.includes(key);
}

export function CardsClient({ initialCards, query = {} }: {
  initialCards: CatalogueTile[];
  query?: { q?: string; bank?: string; category?: string };
}) {
  const cards = useMemo(() => uniqueCatalogueRoutes(initialCards), [initialCards]);
  const category = CATEGORIES.some(item => item.key === query.category) ? query.category! : 'all';
  const initialSearch = typeof query.q === 'string' ? query.q : typeof query.bank === 'string' ? query.bank.replace(/\s+Bank$/i, '') : '';
  const [activeCategory, setActiveCategory] = useState(category);
  const [search, setSearch] = useState(initialSearch);
  const [mounted, setMounted] = useState(false);
  const compare = useCompare();
  const selected = mounted ? compare.cards : [];

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    setActiveCategory(category);
    setSearch(initialSearch);
  }, [category, initialSearch]);

  function updateFilters(nextSearch: string, nextCategory: string) {
    setSearch(nextSearch);
    setActiveCategory(nextCategory);
    const url = new URL(window.location.href);
    url.searchParams.delete('bank');
    if (nextSearch.trim()) url.searchParams.set('q', nextSearch.trim());
    else url.searchParams.delete('q');
    if (nextCategory === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', nextCategory);
    window.history.replaceState(window.history.state, '', url);
  }

  const filtered = cards.filter(card => matchCategory(card, activeCategory) && matchesCatalogueQuery(card, search));

  return (
    <div className="approved-cards-client" id="catalogue">
      <div className="ciq-workspace-surface approved-card-toolbar">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 18, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
          <div><div className="ciq-editorial-kicker">Curated catalogue</div><div style={{ marginTop: 5, fontSize: 13, color: 'var(--ink-3)' }}>Showing {filtered.length} of {cards.length} cards</div></div>
          <input
            type="search"
            aria-label="Search cards or banks"
            placeholder="Search card or bank"
            value={search}
            onChange={e => updateFilters(e.target.value, activeCategory)}
            style={{
              width: '100%', maxWidth: 390, minHeight: 44, padding: '10px 16px',
              border: '1px solid var(--line-strong)', borderRadius: 11, fontSize: 14,
              background: 'var(--surface)', color: 'var(--ink)', outline: 'none',
            }}
          />
        </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {CATEGORIES.map(cat => (
          <button
            key={cat.key}
            aria-pressed={activeCategory === cat.key}
            onClick={() => updateFilters(search, cat.key)}
            style={{
              padding: '7px 14px', borderRadius: 20, fontSize: 12, cursor: 'pointer',
              border: activeCategory === cat.key ? '1px solid var(--ink)' : '1px solid var(--line-strong)',
              background: activeCategory === cat.key ? 'var(--ink)' : 'var(--surface)',
              color: activeCategory === cat.key ? '#fff' : 'var(--ink-1)',
              fontWeight: activeCategory === cat.key ? 600 : 400,
            }}
          >
            {cat.label}
          </button>
        ))}
      </div>
      </div>

      {filtered.length === 0 ? (
        <p style={{ color: 'var(--ink-2)', textAlign: 'center', padding: 40 }}>No cards found.</p>
      ) : (
        <div className="ciq-card-explorer-grid">
          {filtered.map((card, idx) => (
            <div key={card.slug}>
              <CardTile card={toTileCard(card, idx)} href={'/card/' + card.slug} />
              <button type="button" className="approved-secondary mt-2 min-h-11"
                aria-pressed={selected.includes(card.slug)}
                disabled={!mounted || (selected.length >= 4 && !selected.includes(card.slug))}
                onClick={() => selected.includes(card.slug) ? compare.remove(card.slug) : compare.add(card.slug)}>
                {selected.includes(card.slug) ? 'Remove from comparison' : 'Add to compare'}
                <span className="sr-only"> {card.name}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="ciq-card-compare-tray">
        <div><strong>{selected.length ? selected.length + ' of 4 cards selected' : 'Compare cards'}</strong><span>Select cards to compare their fees and benefits.</span></div>
        {selected.length > 0 && <button type="button" className="approved-secondary" onClick={compare.clear}>Clear selection</button>}
        <Link href={compareHref(selected)}>Open comparison</Link>
      </div>
    </div>
  );
}
