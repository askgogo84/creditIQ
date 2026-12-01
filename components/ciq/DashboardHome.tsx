'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronDown, CreditCard, Eye, EyeOff, Plane, Plus, ShieldCheck, Upload } from 'lucide-react'
import { authedFetch } from '@/lib/authed-fetch'
import { withRequestTimeout } from '@/lib/request-timeout'
import { displayRewardDate, indiaToday, rewardDate, walletProductName, type RewardsWalletCard } from '@/lib/rewards-workspace'
import { CardArt } from '@/components/cards/CardArt'
import { SEED_CARDS } from '@/lib/data/seed-cards'
import type { redemptionReadiness } from '@/lib/redemption-engine/readiness'
import { DashboardCashback, DashboardDeadlines } from './DashboardActions'
import { WalletIntelligencePanel } from './WalletIntelligencePanel'
import { RedemptionCoverage } from './RedemptionCoverage'
import { cockpitDisplay, cockpitBody } from './cockpit-fonts'
import './dashboard-today.css'

type SavedCard = RewardsWalletCard & {
  points_balance: number | null
  points_currency?: string
  imported_at?: string | null
  self_entered?: boolean
}

type DashboardCard = {
  id: string
  bank: string
  cardName: string
  points: number | null
  pointsCurrency?: string
  verified: boolean
  selfEntered: boolean
  source?: string
  observedAt?: string | null
  last4?: string | null
  catalogueId?: string | null
  partners?: string[]
  readiness?: ReturnType<typeof redemptionReadiness>
}

type WalletSummary = { availability?: 'available' | 'partial'; cards: DashboardCard[] }

function observedDate(date: string | null | undefined) {
  const day = rewardDate.safeParse(date?.slice(0, 10))
  return day.success ? displayRewardDate(day.data) : 'Date unavailable'
}

export function DashboardHome({ cards: savedCards, onAddCard }: { cards: SavedCard[]; onAddCard: () => void }) {
  const [summary, setSummary] = useState<WalletSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [retry, setRetry] = useState(0)
  const [balancesHidden, setBalancesHidden] = useState(false)
  const [focused, setFocused] = useState<string | null>(null)
  const [today] = useState(() => indiaToday(new Date()))

  useEffect(() => {
    let active = true
    setLoading(true)
    setSummary(null)
    withRequestTimeout(async signal => {
      const response = await authedFetch('/api/cockpit/summary', { signal })
      if (!response.ok) throw new Error('Wallet summary unavailable')
      const data: WalletSummary = await response.json()
      if (!Array.isArray(data?.cards)) throw new Error('Invalid wallet summary')
      return data
    }, 15000).then(data => {
      if (active) setSummary(data)
    }).catch(() => {
      if (active) setSummary(null)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [savedCards, retry])

  const cards: DashboardCard[] = summary?.cards ?? savedCards.map(card => {
    const balance = card.points_balance
    const points = balance != null && Number.isSafeInteger(balance) && balance >= 0 ? balance : null
    const selfEntered = card.source === 'manual' || !!card.self_entered
    return {
      id: card.id, bank: card.bank, cardName: walletProductName(card), points, pointsCurrency: card.points_currency,
      verified: points !== null && card.source === 'statement' && !selfEntered, selfEntered,
      source: card.source, observedAt: card.source === 'statement' && !selfEntered ? card.statement_date ?? card.imported_at : card.imported_at,
    }
  })
  const verifiedCount = cards.filter(card => card.verified).length
  const hasWallet = cards.length > 0
  const verifiedPercent = cards.length ? Math.round(100 * verifiedCount / cards.length) : 0
  const selected = cards.find(card => card.id === focused) ?? cards[0]
  const readiness = selected?.readiness

  return (
    <main className={`ciq-today ${cockpitDisplay.variable} ${cockpitBody.variable}`}>
      <header className="ciq-today-header">
        <div>
          <time dateTime={today}>{displayRewardDate(today)}</time>
          <h1>Today</h1>
          <p>Your card balances, upcoming deadlines and rewards in one place.</p>
        </div>
        <div className="ciq-today-header-actions">
          <Link href="/upload-statement"><Upload size={17} aria-hidden="true" /> Upload statement</Link>
          <button type="button" aria-label="Hide balances" aria-pressed={balancesHidden} onClick={() => setBalancesHidden(hidden => !hidden)}>
            {balancesHidden ? <EyeOff size={17} /> : <Eye size={17} />} {balancesHidden ? 'Show balances' : 'Hide balances'}
          </button>
          <button type="button" className="ciq-today-primary" onClick={onAddCard}><Plus size={18} /> Add a card</button>
        </div>
      </header>

      <section className="ciq-today-panel ciq-today-wallet" id="dashboard-wallet" aria-labelledby="today-wallet">
        <div className="ciq-today-wallet-heading">
          <div className="ciq-today-panel-heading">
            <span className="ciq-today-icon"><CreditCard size={20} aria-hidden="true" /></span>
            <div>
              <h2 id="today-wallet">My cards</h2>
              {hasWallet && <p>{cards.length} saved {cards.length === 1 ? 'card' : 'cards'}</p>}
            </div>
          </div>
          <Link className="ciq-today-text-link" href="/wallet">Manage wallet <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        {hasWallet && (
          <div className="ciq-today-verification">
            <ShieldCheck size={19} aria-hidden="true" />
            <div>
              <p><strong>{verifiedPercent}% verified</strong> · {verifiedCount} of {cards.length} saved {cards.length === 1 ? 'card' : 'cards'}</p>
              <meter min={0} max={cards.length} value={verifiedCount} aria-label="Cards with verified balances" aria-valuetext={`${verifiedCount} of ${cards.length} cards have verified balances`} />
            </div>
          </div>
        )}
        {hasWallet ? (
          <ul className="ciq-today-card-grid">
            {cards.map(card => {
              const slug = SEED_CARDS.find(product => product.id === card.catalogueId)?.slug
              const balanceSource = card.points === null ? 'Balance unknown' : card.verified ? 'Verified' : card.selfEntered ? 'Self-entered' : 'Source unavailable'
              return (
                <li key={card.id}>
                  <details className="ciq-today-card" data-selected={selected?.id === card.id} onToggle={event => { if (event.currentTarget.open) setFocused(card.id) }}>
                    <summary>
                      <span className="ciq-today-card-art" aria-hidden="true">
                        <CardArt card={{ name: card.cardName, slug: slug ?? '' }} width={160} height={101}>
                          <CreditCard size={25} />
                        </CardArt>
                      </span>
                      <span className="ciq-today-card-name"><small>{card.bank}</small><strong>{card.cardName}</strong></span>
                      <ChevronDown size={17} className="ciq-today-card-chevron" aria-hidden="true" />
                      <span className="ciq-today-card-balance">
                        {balancesHidden ? 'Balance hidden' : card.points === null ? 'Unknown' : <>{card.points.toLocaleString('en-IN')} <small>{(card.pointsCurrency || 'points').replaceAll('-', ' ')}</small></>}
                      </span>
                      <span className="ciq-today-card-source"><small data-verified={card.verified}>{balanceSource}</small><small>{observedDate(card.observedAt)}</small></span>
                    </summary>
                    <div className="ciq-today-card-details">
                      <p>{card.points === null ? 'Add a current balance or statement to confirm this card’s rewards.' :
                        card.verified ? (card.source === 'linked' ? 'Balance verified from a linked account.' : 'Balance verified from a saved statement.') :
                          card.selfEntered ? 'Balance entered manually. Upload a recent statement to verify it.' : 'The source of this balance is unavailable.'}</p>
                      {slug && <Link href={'/card/' + slug}>View card terms</Link>}
                      <a href="#dashboard-redemption" onClick={() => setFocused(card.id)}>See redemption options</a>
                    </div>
                  </details>
                </li>
              )
            })}
          </ul>
        ) : <p className="ciq-today-empty">Your wallet is empty. Add a card or upload a statement to see its balance here.</p>}
      </section>

      <div className="ciq-today-columns">
        <DashboardDeadlines wallet={savedCards} balancesHidden={balancesHidden} />
        <DashboardCashback wallet={cards.map(card => card.cardName)} />
      </div>

      <div className="ciq-today-columns ciq-today-secondary">
        <section className="ciq-today-panel" id="dashboard-redemption" aria-labelledby="today-redemption">
          <div className="ciq-today-panel-heading">
            <span className="ciq-today-icon"><Plane size={20} aria-hidden="true" /></span>
            <div><h2 id="today-redemption">Explore your redemption options</h2></div>
          </div>
          {selected && (
            <label className="ciq-today-redemption-card">
              <span>Card to redeem with</span>
              <select value={selected.id} onChange={event => setFocused(event.target.value)}>
                {cards.map(card => <option key={card.id} value={card.id}>{card.cardName}{card.last4 && !balancesHidden ? ` · •••• ${card.last4}` : ''}</option>)}
              </select>
            </label>
          )}
          <p role="status">
            {loading ? 'Loading redemption readiness…' : !summary ? 'We could not load redemption readiness.' :
              summary.availability === 'partial' ? 'Partial wallet: some balances are unknown.' :
                readiness?.reason ?? (cards.length ? 'Value depends on the redemption and booking.' : 'Add a card to check redemption readiness.')}
          </p>
          {!summary && !loading && <p>Your saved card identity is unchanged. <button type="button" onClick={() => setRetry(current => current + 1)}>Retry</button></p>}
          {readiness?.ratio && <p>
            {readiness.programme} · {readiness.ratio.value.fromUnits} bank points → {readiness.ratio.value.toUnits} programme point.{' '}
            <a href={readiness.ratio.source_url} target="_blank" rel="noreferrer">Issuer source · {readiness.ratio.as_of}</a>
          </p>}
          {!!readiness?.blockers.length && <ul className="ciq-today-blockers">{readiness.blockers.map(blocker => <li key={blocker}>{blocker}</li>)}</ul>}
          {!!selected?.partners?.length && <p>{selected.partners.join(' · ')}</p>}
          {readiness?.coverage && <RedemptionCoverage routes={readiness.coverage} />}
          <Link className="ciq-today-text-link" href="/optimize">Open points optimiser <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link className="ciq-today-text-link" href="/trip-planner">Plan a trip <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link className="ciq-today-text-link" href="/transfer-partners">Explore transfer partners <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>
        <div className="ciq-today-panel ciq-today-intelligence">
          <h2>Card intelligence</h2>
          <WalletIntelligencePanel cardName={selected?.cardName} bank={selected?.bank} />
          <Link className="ciq-today-text-link" href="/cira">Ask CIRA <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
    </main>
  )
}
