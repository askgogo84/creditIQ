'use client'

import { useState } from 'react'
import Link from 'next/link'
import { cashbackBuckets, rankCashback, type CashbackBudget } from '@/lib/rewards-cashback'
import { compareHref } from '@/lib/catalogue-routes'
import { formatRewardRupees } from '@/lib/rewards-workspace'
import { SpendReview } from './SpendReview'

export function CashbackComparison({ walletNames }: { walletNames: readonly string[] | null }) {
  const [selected, setSelected] = useState<'all' | 'wallet'>('all')
  const [prime, setPrime] = useState(false)
  const [maxFee, setMaxFee] = useState(1000)
  const [amounts, setAmounts] = useState<Partial<Record<keyof CashbackBudget, string>>>({})
  const budget = Object.fromEntries(cashbackBuckets.map(({ key }) => [key, Number(amounts[key] ?? 0)])) as CashbackBudget
  const total = Object.values(budget).reduce((sum, amount) => sum + amount, 0)
  const valid = Object.values(budget).every(amount => Number.isSafeInteger(amount) && amount >= 0) && total <= 500_000
  const results = valid && total > 0 ? rankCashback(budget, prime, maxFee, selected === 'wallet' ? walletNames ?? [] : undefined) : []

  return (
    <section id="cashback" aria-labelledby="cashback-title" className="ciq-reward-panel scroll-mt-24">
      <h2 id="cashback-title">Compare cashback</h2>
      <p>Estimate rewards across three cards with issuer-checked rules. Enter each eligible purchase in one category.</p>
      <SpendReview onApply={values => setAmounts(Object.fromEntries(
        Object.entries(values).map(([key, amount]) => [key, amount ? String(amount) : '']),
      ))} />
      <fieldset className="ciq-reward-form">
        <legend className="sr-only">Monthly spending in rupees</legend>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cashbackBuckets.map(({ key, label }) => <label key={key}>{label} (₹ per month)
            <input type="number" min={0} max={500000} step={1} placeholder="0" value={amounts[key] ?? ''}
              onChange={event => setAmounts({ ...amounts, [key]: event.target.value })} />
          </label>)}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label>Compare<select value={selected} onChange={event => setSelected(event.target.value === 'wallet' ? 'wallet' : 'all')}>
            <option value="all">All three supported cards</option>
            <option value="wallet" disabled={walletNames === null}>My saved cards</option>
          </select></label>
          <label>Maximum annual fee<select value={maxFee} onChange={event => setMaxFee(Number(event.target.value))}>
            <option value={1000}>Up to ₹1,000</option>
            <option value={500}>Up to ₹500</option>
            <option value={0}>No annual fee</option>
          </select></label>
        </div>
        <label className="mt-2 flex min-h-11 items-center gap-2"><input type="checkbox" checked={prime}
          onChange={event => setPrime(event.target.checked)} /> I have Amazon Prime</label>
      </fieldset>
      <p role="status">{!valid ? 'Enter whole rupee amounts up to ₹5 lakh in total.' : total > 0
        ? formatRewardRupees(total) + ' in monthly spending' : 'Enter monthly spending to see estimates.'}</p>
      {valid && total > 0 && !results.length && <p>No supported card matches your filters. Change the fee limit or compare all supported cards.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {results.map(card => <article key={card.slug} className="ciq-reward-result">
          <h3><Link className="underline" href={'/card/' + card.slug}>{card.name}</Link></h3>
          <strong>{formatRewardRupees(card.net)}</strong>
          <p className="text-sm">Estimated annual value after the listed renewal fee</p>
          <p className="text-sm">Paid as {card.currency}</p>
          <details>
            <summary className="min-h-11 cursor-pointer py-2">How it’s calculated</summary>
            <dl>
              {card.lines.filter(line => line.value > 0).map(line => <div key={line.buckets.join('-')}>
                <dt>{line.buckets.map(bucket => cashbackBuckets.find(item => item.key === bucket)?.label).join(', ')} · {line.rate}%{line.cap && ' · ' + formatRewardRupees(line.cap) + (line.months === 3 ? ' quarterly cap' : ' cycle cap')}</dt>
                <dd>{formatRewardRupees(line.value)} per year</dd>
              </div>)}
              <div><dt>Estimated gross reward</dt><dd>{formatRewardRupees(card.gross)}</dd></div>
              <div><dt>Listed renewal fee</dt><dd>{formatRewardRupees(card.fee)} before taxes</dd></div>
            </dl>
            <a href={card.source} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline">
              Issuer terms · checked {card.checked}
            </a>
          </details>
        </article>)}
      </div>
      {results.length > 1 && <Link className="approved-secondary min-h-11" href={compareHref(results.map(card => card.slug))}>Open full card comparison</Link>}
      <p className="text-sm">Assumes the same eligible spend each month. GST, joining fees, fee waivers, exclusions and temporary or preferred-merchant offers are outside this estimate. Check which purchases qualify before relying on the result.</p>
    </section>
  )
}
