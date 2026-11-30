import { getPublicCatalogue } from '@/lib/public-catalogue'
import { CompareClient } from './CompareClient'

export const metadata = { title: 'Compare Indian Credit Cards | CreditIQ' }

export default async function ComparePage({ searchParams }: { searchParams: { cards?: string } }) {
  const cards = (await getPublicCatalogue()).map(({
    id, slug, name, bank, annual_fee_inr, joining_fee_inr, fee_waiver_spend_inr, base_reward_rate, forex_markup_percent, lounges, last_verified,
  }) => ({ id, slug, name, bank, annual_fee_inr, joining_fee_inr, fee_waiver_spend_inr, base_reward_rate, forex_markup_percent, lounges, last_verified }))
  return <CompareClient cards={cards} requested={typeof searchParams.cards === 'string' ? searchParams.cards : undefined} />
}
