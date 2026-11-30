'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { DesignFooter } from '@/components/design/Footer'
import { PageHeader } from '@/components/ciq/PageHeader'
import { canonicalCardSlug, compareHref, matchesCatalogueQuery } from '@/lib/catalogue-routes'
import { CARD_ISSUER_COMPARISON } from '@/lib/data/card-issuer-comparison'
import { isFieldUnverified, isFieldUnknown } from '@/lib/data/unverified-cards'
import { useCompare } from '@/lib/store'
import type { CreditCard } from '@/lib/types'
import { formatINRFull } from '@/lib/utils'

const presets = [
  { cards: ['hdfc-infinia', 'axis-magnus'], label: 'HDFC Infinia vs standard Axis Magnus' },
  { cards: ['hdfc-regalia-gold', 'axis-magnus-burgundy'], label: 'HDFC Regalia Gold vs Axis Magnus Burgundy' },
  { cards: ['sbi-cashback', 'icici-amazon-pay'], label: 'SBI Cashback vs Amazon Pay ICICI' },
  { cards: ['hdfc-millennia', 'axis-ace'], label: 'HDFC Millennia vs Axis ACE' },
  { cards: ['icici-amazon-pay', 'axis-flipkart'], label: 'Amazon Pay ICICI vs Flipkart Axis' },
]

function amount(card: CompareCard, field: 'annual_fee_inr' | 'joining_fee_inr' | 'fee_waiver_spend_inr' | 'base_reward_rate' | 'forex_markup_percent', percentage = false) {
  const value = card[field]
  if (value == null || !Number.isFinite(value) || isFieldUnknown(card.slug, field)) return 'Unknown'
  const label = percentage ? value + '%' : formatINRFull(value)
  return isFieldUnverified(card.slug, field) ? label + ' · catalogue value disputed' : label
}

type CompareCard = Pick<CreditCard, 'id' | 'slug' | 'name' | 'bank' | 'annual_fee_inr' | 'joining_fee_inr' | 'fee_waiver_spend_inr' | 'base_reward_rate' | 'forex_markup_percent' | 'lounges' | 'last_verified'>

const termsFor = (card: CompareCard) => CARD_ISSUER_COMPARISON.find(entry => entry.slug === card.slug)

const rows: { label: string; render: (card: CompareCard) => React.ReactNode }[] = [
  { label: 'Annual fee', render: card => amount(card, 'annual_fee_inr') },
  { label: 'Joining fee', render: card => amount(card, 'joining_fee_inr') },
  { label: 'Eligible spend for renewal waiver', render: card => amount(card, 'fee_waiver_spend_inr') },
  { label: 'Base rewards', render: card => {
    const terms = termsFor(card)
    return terms ? terms.baseEarn.points + ' ' + terms.rewardCurrency + ' per ' + formatINRFull(terms.baseEarn.perEligibleSpendInr) : amount(card, 'base_reward_rate', true)
  } },
  { label: 'Forex markup', render: card => amount(card, 'forex_markup_percent', true) },
  { label: 'Lounge access', render: card => card.slug === 'axis-magnus' ? 'Limits need issuer reconfirmation' :
    Array.isArray(card.lounges) && card.lounges.length > 0 ? card.lounges.map(lounge => lounge.type + ' · ' + lounge.network).join(', ') : 'No access recorded' },
  { label: 'Evidence', render: card => {
    const terms = termsFor(card)
    return terms ? <><a className="underline" href={terms.issuerProductUrl}>Issuer terms</a><br /><time dateTime={terms.lastVerified}>{terms.lastVerified}</time></> :
      card.last_verified ? 'Catalogue check: ' + card.last_verified.slice(0, 10) : 'Check date unavailable'
  } },
  { label: 'Conditions', render: card => termsFor(card)?.conditions.join(' ') ?? 'Confirm current terms with the issuer.' },
]

export function CompareClient({ cards, requested }: { cards: CompareCard[]; requested?: string }) {
  const [mounted, setMounted] = useState(false)
  const [search, setSearch] = useState('')
  const [showPicker, setShowPicker] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const stored = useCompare(state => state.cards)
  const [edited, setEdited] = useState<{ original: string | undefined; slugs: string[] }>()
  useEffect(() => setMounted(true), [])

  const chosen = edited && edited.original === requested ? edited.slugs : (
    requested !== undefined ? requested.split(',') : mounted ? stored : []
  )
  const selectedCards = chosen.slice(0, 4).reduce<CompareCard[]>((result, id) => {
    const card = cards.find(item => item.slug === canonicalCardSlug(id)) ?? cards.find(item => item.id === id)
    if (card && !result.some(item => item.slug === card.slug)) result.push(card)
    return result
  }, [])
  const selected = selectedCards.map(card => card.slug)
  const filtered = cards.filter(card => !selected.includes(card.slug) && matchesCatalogueQuery(card, search)).slice(0, 20)

  function update(slugs: string[]) {
    setEdited({ original: requested, slugs })
    useCompare.setState({ cards: slugs })
    setCopyStatus('')
    const url = new URL(window.location.href)
    url.searchParams.set('cards', slugs.join(','))
    window.history.replaceState(window.history.state, '', url)
  }

  async function copyComparison() {
    try {
      await navigator.clipboard.writeText(new URL(compareHref(selected), window.location.origin).href)
      setCopyStatus('Link copied.')
    } catch {
      setCopyStatus('Could not copy the link. Copy the address from your browser.')
    }
  }

  return (
    <div className="ciq-product-page">
      <PageHeader title={<>Compare <span style={{ color: 'var(--copper)' }}>credit cards</span></>}
        subtitle="See fees, rewards and documented benefits side by side. Add up to four cards."
        maxWidth={1100} showTabs={false} />
      <section className="space-y-5 pb-12 pt-4">
        <div className="flex flex-wrap gap-2">
          {selectedCards.map(card => <div key={card.slug} className="approved-secondary flex min-h-11 items-center gap-3">
            <Link className="underline" href={'/card/' + card.slug}>{card.name}</Link>
            <button type="button" className="min-h-11 px-2" aria-label={'Remove ' + card.name} onClick={() => update(selected.filter(slug => slug !== card.slug))}>×</button>
          </div>)}
          {selected.length < 4 && <button className="approved-primary min-h-11" type="button" aria-expanded={showPicker} onClick={() => setShowPicker(!showPicker)}>Add a card</button>}
          {selected.length > 0 && <button className="approved-secondary min-h-11" type="button" onClick={copyComparison}>Copy comparison link</button>}
        </div>
        {copyStatus && <p role="status">{copyStatus}</p>}
        {showPicker && selected.length < 4 && (
          <div className="space-y-3 rounded-xl border border-[var(--line)] p-4">
            <label className="block" htmlFor="compare-search">Search cards or banks</label>
            <input id="compare-search" className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3" type="search" value={search} onChange={event => setSearch(event.target.value)} />
            <div className="grid max-h-64 gap-2 overflow-auto sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map(card => <button className="approved-secondary min-h-11 text-left" key={card.slug} type="button" onClick={() => { update([...selected, card.slug]); setSearch('') }}>{card.name}</button>)}
              {filtered.length === 0 && <p>No matching cards.</p>}
            </div>
          </div>
        )}
        {requested && selected.length === 0 && <p role="status">The cards in this link could not be found. Choose cards from the catalogue below.</p>}
        {selected.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-[var(--line)]" tabIndex={0} role="region" aria-label="Card comparison">
            <table className="w-full min-w-max text-left text-sm">
              <thead className="bg-[var(--bg-2)]"><tr><th scope="col" className="p-3">Feature</th>{selectedCards.map(card => <th key={card.slug} scope="col" className="max-w-56 whitespace-normal p-3">{card.name}</th>)}</tr></thead>
              <tbody>
                {rows.map(row => <tr key={row.label} className="border-t border-[var(--line)]">
                  <th scope="row" className="max-w-40 whitespace-normal p-3 font-medium">{row.label}</th>
                  {selectedCards.map(card => <td key={card.slug} className="w-56 max-w-56 whitespace-normal p-3">{row.render(card)}</td>)}
                </tr>)}
              </tbody>
            </table>
          </div>
        )}
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Popular comparisons</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {presets.filter(preset => preset.cards.every(slug => cards.some(card => card.slug === slug))).map(preset => <Link key={preset.label} className="approved-secondary min-h-11" href={compareHref(preset.cards)}>{preset.label}</Link>)}
          </div>
        </section>
        <Link href="/cards" className="inline-flex min-h-11 items-center underline">Browse all cards</Link>
      </section>
      <DesignFooter />
    </div>
  )
}
