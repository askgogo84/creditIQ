'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { PageHeader } from '@/components/ciq/PageHeader'
import { CashbackComparison } from '@/components/ciq/rewards/CashbackComparison'
import { RewardTracker } from '@/components/ciq/rewards/RewardTracker'
import { ExpertReviews } from '@/components/ciq/rewards/ExpertReviews'
import { loadWalletCards } from '@/lib/load-wallet-cards'
import { walletProductName, type RewardsWalletCard } from '@/lib/rewards-workspace'
import './rewards.css'

const moreTools = [
  { title: 'Loyalty balances', href: '/loyalty-tracker', detail: 'Track airline and hotel balances on this device.' },
  { title: 'Statement Truth', href: '/statement-truth', detail: 'Read points, spending and finance charges from a PDF.' },
  { title: 'Transfer partners', href: '/transfer-partners', detail: 'Check programme routes before moving points.' },
  { title: 'Airport lounges', href: '/lounge-tracker', detail: 'Look up published card benefits and conditions.' },
  { title: 'Card updates', href: '/feed', detail: 'Read changes to rewards, caps and benefits.' },
  { title: 'Credit report', href: '/credit-score', detail: 'Get your report directly from the credit bureau.' },
]

export default function RewardsWorkspace() {
  const [wallet, setWallet] = useState<RewardsWalletCard[] | null>(null)
  const [walletError, setWalletError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    void loadWalletCards<RewardsWalletCard>().then(cards => {
      if (active) setWallet(cards)
    }).catch(() => {
      if (active) setWalletError(true)
    })
    return () => { active = false }
  }, [attempt])

  return (
    <main className="ciq-product-page ciq-rewards">
      <PageHeader title="Rewards workspace" subtitle="See what’s due and make more of the cards you already carry." />
      <nav aria-label="Rewards workspace" className="flex flex-wrap gap-2">
        <a className="approved-secondary min-h-11" href="#dates">Dates and targets</a>
        <a className="approved-secondary min-h-11" href="#cashback">Compare cashback</a>
        <a className="approved-secondary min-h-11" href="#tools">More rewards tools</a>
      </nav>
      {walletError && <p role="alert">Your saved cards could not be loaded. <button type="button"
        className="approved-secondary min-h-11" onClick={() => { setWalletError(false); setAttempt(attempt + 1) }}>Retry wallet</button></p>}
      <RewardTracker wallet={wallet} />
      <CashbackComparison walletNames={wallet?.map(walletProductName) ?? null} />
      <ExpertReviews walletNames={wallet?.map(walletProductName) ?? []} />
      <section id="tools" aria-labelledby="tools-title" className="ciq-reward-panel scroll-mt-24">
        <h2 id="tools-title">More rewards tools</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {moreTools.map(tool => <Link key={tool.href} className="ciq-reward-link" href={tool.href}>
            <h3>{tool.title}<ArrowUpRight size={16} aria-hidden /></h3>
            <p>{tool.detail}</p>
          </Link>)}
        </div>
      </section>
    </main>
  )
}
