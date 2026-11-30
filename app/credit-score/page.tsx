import { Header } from '@/components/Header'
import { DesignFooter } from '@/components/design/Footer'
import { ExternalLink } from 'lucide-react'

const tips = [
  { title: 'Review your report', detail: 'Check the accounts, balances, and payment history. Raise a dispute with the bureau if something is wrong.' },
  { title: 'Pay the total due by the due date where possible', detail: 'Paying only the minimum can leave interest accruing and suspend the interest-free period. Check your issuer’s terms.' },
  { title: 'Compare before applying', detail: 'Lenders may consider your credit history, income, existing debt and their own eligibility rules. A score alone cannot predict approval.' },
]

export default function CreditScorePage() {
  return (
    <>
      <Header />
      <main className="shell pb-16 pt-36">
        <header className="max-w-3xl space-y-4">
          <h1 className="text-4xl font-semibold sm:text-6xl">Check your credit report</h1>
          <p className="max-w-2xl text-lg">TransUnion CIBIL provides one free score and report per calendar year. Checking your own report with CIBIL does not affect your score.</p>
          <a className="approved-primary inline-flex min-h-11 items-center gap-2" href="https://www.cibil.com/freecibilscore" target="_blank" rel="noopener noreferrer">
            Get your report from CIBIL <ExternalLink aria-hidden size={16} />
          </a>
          <p className="text-sm">You’ll sign in and share identity details on CIBIL’s website.</p>
        </header>
        <section className="mt-12 max-w-3xl" aria-labelledby="credit-report-tips">
          <h2 id="credit-report-tips" className="text-2xl font-semibold">What to check</h2>
          <div className="mt-4 grid gap-4">
            {tips.map(tip => <article key={tip.title} className="rounded-xl border border-[var(--line)] bg-white p-5">
              <h3 className="font-semibold">{tip.title}</h3>
              <p className="mt-1">{tip.detail}</p>
            </article>)}
          </div>
          <a href="https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13155"
            className="mt-4 inline-flex min-h-11 items-center underline" target="_blank" rel="noopener noreferrer">RBI guidance on card interest and charges</a>
        </section>
      </main>
      <DesignFooter />
    </>
  )
}
