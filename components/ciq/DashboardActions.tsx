'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CASHBACK_CATEGORIES, estimateCashback } from '@/lib/cashback-estimate'
import { SEED_CARDS } from '@/lib/data/seed-cards'
import { formatINRFull } from '@/lib/utils'

type Balance = { id: string; name: string; points: number | null; currency?: string; verified: boolean; date?: string | null }

function names(value: string) {
  return value.toLowerCase().replace(/\bcredit card\s*$/, '').replace(/[^a-z0-9]+/g, ' ').trim()
}

export function DashboardActions({ balances, onAddCard }: { balances: Balance[]; onAddCard: () => void }) {
  const [amount, setAmount] = useState('')
  const [bucket, setBucket] = useState('online')
  const [hidden, setHidden] = useState(false)
  const category = CASHBACK_CATEGORIES.find(item => item.bucket === bucket)
  const spend = Number(amount)
  const held = new Set(balances.map(card => names(card.name)))
  const candidates = SEED_CARDS.filter(card => held.has(names(card.name)) && card.reward_currency === 'cashback')
  const estimate = Number.isSafeInteger(spend) && spend > 0 && spend <= 500000 ? candidates.flatMap(card => {
    const monthly = estimateCashback(card, { monthly_total_inr: spend, ...(category?.field ? { [category.field]: spend } : {}) }, 'provided')
    return monthly ? [{ card, value: monthly.gross_rewards_inr / 12 }] : []
  }).sort((a, b) => b.value - a.value)[0] : null

  return (
    <section aria-label="Wallet actions" className="my-3 grid gap-3 px-4 sm:grid-cols-2 lg:px-0">
      <article className="rounded-xl border border-[var(--line)] bg-white p-4">
        <h2 className="text-lg font-semibold">What to do next</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="approved-primary min-h-11" type="button" onClick={onAddCard}>Add a card</button>
          {balances.length > 0 && <Link className="approved-secondary min-h-11" href="/wallet">Manage wallet</Link>}
          <Link className="approved-secondary min-h-11" href="/rewards">Track rewards</Link>
          <Link className="approved-secondary min-h-11" href={balances.some(card => !card.verified) || balances.length === 0 ? '/upload-statement' : '/trip-planner'}>
            {balances.some(card => !card.verified) || balances.length === 0 ? 'Import statement' : 'Explore a trip'}
          </Link>
        </div>
        {balances.length > 0 && <details className="mt-3">
          <summary className="min-h-11 cursor-pointer py-2">Saved balances by card</summary>
          <button type="button" className="approved-secondary min-h-11" aria-pressed={hidden} onClick={() => setHidden(!hidden)}>{hidden ? 'Show these balances' : 'Hide these balances'}</button>
          <ul className="mt-2 divide-y divide-[var(--line)]">
            {balances.map(card => <li key={card.id} className="py-2 text-sm">
              <strong>{card.name}</strong>
              <p>{hidden ? '••••' : card.points === null ? 'Balance unavailable' : card.points.toLocaleString('en-IN') + ' ' + (card.currency?.replace(/-/g, ' ') || 'points')}</p>
              <small>{card.points === null ? 'Unknown source balance' : card.verified ? 'From statement' : 'Self-entered'}{card.date && ' · ' + card.date.slice(0, 10)}</small>
            </li>)}
          </ul>
        </details>}
      </article>
      <article className="rounded-xl border border-[var(--line)] bg-white p-4">
        <h2 className="text-lg font-semibold">Estimate cashback with your cards</h2>
        <p className="my-2 text-sm">Compare supported cashback cards for a purchase category.</p>
        {candidates.length ? <>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-sm">Spend this month (₹)
              <input className="block min-h-11 w-full rounded-md border border-[var(--line)] p-2" type="number" min={1} max={500000} step={1} value={amount} onChange={event => setAmount(event.target.value)} />
            </label>
            <label className="text-sm">Category
              <select className="block min-h-11 w-full rounded-md border border-[var(--line)] bg-white p-2 capitalize" value={bucket} onChange={event => setBucket(event.target.value)}>
                {CASHBACK_CATEGORIES.map(item => <option key={item.bucket} value={item.bucket}>{item.bucket}</option>)}
              </select>
            </label>
          </div>
          {amount && <p className="mt-2 text-sm" aria-live="polite">{estimate
            ? <><Link href={'/card/' + estimate.card.slug} className="underline">{estimate.card.name}</Link> could earn about {formatINRFull(Math.round(estimate.value))} before fees. Confirm caps and eligibility with the issuer.</>
            : 'No supported estimate for this amount.'}</p>}
        </> : <Link className="approved-secondary min-h-11" href="/cards?category=cashback">Explore supported cashback cards</Link>}
      </article>
    </section>
  )
}
