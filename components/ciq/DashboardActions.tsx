'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CalendarClock, ChevronDown, Clock3, CreditCard, ShoppingBag, Target } from 'lucide-react'
import { CASHBACK_CATEGORIES, estimateCashback } from '@/lib/cashback-estimate'
import { SEED_CARDS } from '@/lib/data/seed-cards'
import { cashbackBuckets, rankCashback, type CashbackBudget } from '@/lib/rewards-cashback'
import {
  daysUntil, displayRewardDate, formatRewardRupees, indiaToday, rewardKinds, rewardUrgency,
  statementRewardExpiries, walletProductKey, walletProductName,
  type RewardAction, type RewardKind, type RewardsWalletCard,
} from '@/lib/rewards-workspace'
import { useRewardActions } from './rewards/useRewardActions'

const deadlineIcons = { bill: CreditCard, expiry: Clock3, waiver: Target, milestone: Target }
const monthFormat = new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'UTC' })
const dayFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', timeZone: 'UTC' })
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 })

type Deadline = {
  id: string
  kind: RewardKind
  name: string
  date: string
  href: string
  source: string
  progress?: Pick<RewardAction, 'amount' | 'target'>
}

export function DashboardDeadlines({ wallet, balancesHidden }: {
  wallet: readonly RewardsWalletCard[]
  balancesHidden: boolean
}) {
  const reminders = useRewardActions(true)
  const [today] = useState(() => indiaToday(new Date()))
  const open = reminders.rows ?? []
  const deadlines: Deadline[] = [
    ...open.map(row => ({
      id: row.id, kind: row.kind, name: row.label, date: row.due_date,
      href: '/rewards#reminder-' + row.id, source: 'Your reminder', progress: row,
    })),
    ...statementRewardExpiries(wallet, today).filter(({ expiry }) => expiry >= today).map(({ card, expiry }) => ({
      id: 'statement-' + card.id, kind: 'expiry' as const, name: walletProductName(card), date: expiry,
      href: '/rewards#expiry-' + card.id, source: 'Saved statement',
    })),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name))

  return (
    <section className="ciq-today-panel ciq-today-deadlines" aria-labelledby="today-deadlines">
      <div className="ciq-today-panel-heading">
        <span className="ciq-today-icon"><CalendarClock size={20} aria-hidden="true" /></span>
        <div><h2 id="today-deadlines">Due next</h2><p>Bills, points expiries and spending targets.</p></div>
      </div>
      {!reminders.ready && (
        <div role="status" className="ciq-today-deadline-status">
          {reminders.error ? <>Reminders could not be loaded. <button type="button" onClick={() => void reminders.load()}>Retry</button></> : 'Checking your reminders…'}
        </div>
      )}
      {deadlines.length ? (
        <ul className="ciq-today-timeline">
          {deadlines.slice(0, 3).map(deadline => {
            const Icon = deadlineIcons[deadline.kind]
            const urgency = daysUntil(deadline.date, today)
            const { target, amount } = deadline.progress ?? {}
            const showsProgress = !balancesHidden && target != null && amount != null
            return (
              <li key={deadline.id}>
                <Link href={deadline.href} className="ciq-today-deadline">
                  <time dateTime={deadline.date} aria-label={displayRewardDate(deadline.date)} className={urgency <= 0 ? 'ciq-today-due' : ''}>
                    <strong>{dayFormat.format(new Date(deadline.date))}</strong>
                    <span>{monthFormat.format(new Date(deadline.date))}</span>
                  </time>
                  <div className="ciq-today-deadline-body">
                    <small><Icon size={13} aria-hidden="true" /> {rewardKinds[deadline.kind]} · {deadline.source}</small>
                    <strong>{deadline.name}</strong>
                    <span className={urgency <= 0 ? 'ciq-today-urgent' : ''}>{rewardUrgency(deadline.date, today, deadline.kind)}</span>
                    {showsProgress && <div className="ciq-today-target">
                      <progress aria-label={deadline.name + ' eligible spend progress'} value={Math.min(amount, target)} max={target} />
                      <small>{amount >= target ? 'Target reached based on your entries' : formatRewardRupees(amount) + ' of ' + formatRewardRupees(target) + ' eligible spend'}</small>
                    </div>}
                  </div>
                  <ArrowRight size={17} aria-hidden="true" className="ciq-today-next" />
                </Link>
              </li>
            )
          })}
        </ul>
      ) : reminders.ready && (
        <p className="ciq-today-empty">Nothing due yet. Add a reminder for the next date you want to track.</p>
      )}
      <Link className="ciq-today-text-link" href="/rewards#dates">Manage dates and reminders <ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
  )
}

const categories = [
  { value: 'online', label: 'Online shopping' },
  { value: 'grocery', label: 'Groceries' },
  { value: 'dining', label: 'Dining' },
  { value: 'travel', label: 'Travel' },
  { value: 'utility', label: 'Utilities' },
  { value: 'fuel', label: 'Fuel' },
] as const
type Category = (typeof categories)[number]['value']

type CashbackEstimate = {
  slug: string
  name: string
  value: number
  date: string
  payout?: string
  source?: string
  rules: { rate: number; cap?: number; period?: string; annualCap?: number; notes?: string }[]
}

function compareWalletCashback(wallet: readonly string[], category: Category, amount: number): CashbackEstimate[] {
  const budget = Object.fromEntries(cashbackBuckets.map(({ key }) => [key, key === 'online' ? amount : 0])) as CashbackBudget
  const sourced = category === 'online' ? rankCashback(budget, false, Infinity, wallet).map(card => ({
    slug: card.slug, name: card.name, value: card.gross / 12, date: card.checked, payout: card.currency, source: card.source,
    rules: card.lines.filter(line => line.buckets.includes('online')).map(line => ({
      rate: line.rate, cap: line.cap, period: line.months === 3 ? 'quarter' : 'month',
    })),
  })) : []
  const seen = new Set(sourced.map(card => card.slug))
  const owned = new Set(wallet.map(walletProductKey))
  const categoryField = CASHBACK_CATEGORIES.find(item => item.bucket === category)?.field
  const estimates: CashbackEstimate[] = [...sourced]

  if (categoryField) for (const card of SEED_CARDS) {
    if (seen.has(card.slug) || !owned.has(walletProductKey(card.name))) continue
    // Match the literal category. Merchant, portal and partner rates cannot stand in for generic spend.
    const rules = card.category_rewards.filter(rule => rule.category === category && rule.unit === 'percent')
    if (!rules.length) continue
    const result = estimateCashback({ ...card, category_rewards: rules }, { monthly_total_inr: amount, [categoryField]: amount }, 'provided')
    if (!result || !card.last_verified) continue
    seen.add(card.slug)
    estimates.push({
      slug: card.slug, name: card.name, value: result.gross_rewards_inr / 12, date: card.last_verified,
      rules: rules.map(rule => ({
        rate: rule.rate, cap: rule.cap_inr_monthly, period: 'month', annualCap: rule.cap_inr_annual, notes: rule.notes,
      })),
    })
  }
  return estimates.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
}

export function DashboardCashback({ wallet }: { wallet: readonly string[] }) {
  const [category, setCategory] = useState<Category>('online')
  const [amount, setAmount] = useState('')
  const spend = Number(amount)
  const valid = Number.isSafeInteger(spend) && spend >= 1 && spend <= 500_000
  const estimates = valid ? compareWalletCashback(wallet, category, spend) : []
  const highest = estimates[0]?.value ?? 0

  return (
    <section className="ciq-today-panel ciq-today-cashback" aria-labelledby="today-cashback">
      <div className="ciq-today-panel-heading">
        <span className="ciq-today-icon"><ShoppingBag size={20} aria-hidden="true" /></span>
        <div><h2 id="today-cashback">Which card should I use?</h2><p>Compare estimated cashback on your saved cards.</p></div>
      </div>
      {wallet.length === 0 ? <p className="ciq-today-empty">Add a card to compare cashback from your wallet.</p> : (
        <>
          <fieldset className="ciq-today-categories" aria-label="Spending category">
            {categories.map(({ value, label }) => <label key={value}>
              <input type="radio" name="dashboard-spend-category" value={value} checked={value === category}
                onChange={() => setCategory(value)} />
              <span>{label}</span>
            </label>)}
          </fieldset>
          <label className="ciq-today-amount">Spend this month
            <span><span aria-hidden="true">₹</span><input type="number" inputMode="numeric" min={1} max={500000} step={1}
              aria-invalid={amount !== '' && !valid} aria-describedby="today-cashback-feedback"
              placeholder="e.g. 5,000" value={amount} onChange={event => setAmount(event.target.value)} /></span>
          </label>
          <p id="today-cashback-feedback" className="ciq-today-cashback-note" role="status">
            {!amount ? 'Enter an amount to compare eligible spending.' : !valid ? 'Enter a whole rupee amount from ₹1 to ₹5,00,000.' :
              !estimates.length ? 'No supported cashback estimate for this category on your saved cards.' :
                'Estimated monthly rewards before fees. Assumes eligible spend and unused caps.'}
          </p>
          {!!estimates.length && (
            <ol className="ciq-today-chart" aria-label="Estimated cashback by card">
              {estimates.map(estimate => <li key={estimate.slug}>
                <details key={estimate.slug + category}>
                  <summary>
                    <span>{estimate.name}{estimate.payout === 'Amazon Pay balance' && <small className="ciq-today-payout">{estimate.payout}</small>}</span>
                    <strong>{rupees.format(estimate.value)}</strong>
                    <ChevronDown size={16} aria-hidden="true" />
                    <span className="ciq-today-bar" aria-hidden="true"><span style={{ width: (highest > 0 ? 100 * estimate.value / highest : 0) + '%' }} /></span>
                  </summary>
                  <div className="ciq-today-estimate-rules">
                    {estimate.payout && <p>Paid as {estimate.payout}.</p>}
                    {estimate.rules.map((rule, index) => <p key={index}>
                      {rule.rate}% on eligible spending{rule.cap != null ? ', capped at ' + formatRewardRupees(rule.cap) + ' per ' + rule.period : ''}
                      {rule.annualCap != null ? ', with a ' + formatRewardRupees(rule.annualCap) + ' annual cap' : ''}.
                      {rule.notes && ' ' + rule.notes}
                    </p>)}
                    <p>Catalogue checked {displayRewardDate(estimate.date)}.</p>
                    {estimate.source && <a href={estimate.source} target="_blank" rel="noreferrer">Issuer terms</a>}
                    <Link href={'/card/' + estimate.slug}>CreditIQ card details</Link>
                  </div>
                </details>
              </li>)}
            </ol>
          )}
        </>
      )}
      <Link className="ciq-today-text-link" href="/rewards#cashback">Compare more cashback cards <ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
  )
}
