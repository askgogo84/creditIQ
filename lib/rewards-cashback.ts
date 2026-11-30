import { walletProductKey } from './rewards-workspace'

export const cashbackBuckets = [
  { key: 'online', label: 'Other online shopping' },
  { key: 'store', label: 'In-store purchases' },
  { key: 'amazon', label: 'Amazon shopping' },
  { key: 'flipkart', label: 'Flipkart' },
  { key: 'myntra', label: 'Myntra' },
  { key: 'cleartrip', label: 'Cleartrip' },
] as const

type Bucket = (typeof cashbackBuckets)[number]['key']
export type CashbackBudget = Record<Bucket, number>
type Rule = { buckets: readonly Bucket[]; rate: number; cap?: number; months?: number }
type CashbackProduct = {
  slug: string
  name: string
  aliases: readonly string[]
  fee: number
  currency: 'statement cashback' | 'Amazon Pay balance'
  source: string
  checked: string
  rules: (prime: boolean) => readonly Rule[]
}

const products: readonly CashbackProduct[] = [
  {
    slug: 'sbi-cashback', name: 'CASHBACK SBI Card', aliases: ['SBI Cashback Credit Card', 'SBI Cashback'],
    fee: 999, currency: 'statement cashback',
    source: 'https://www.sbicard.com/en/faq/cashback-sbi-card-faq.page', checked: '2026-11-30',
    rules: () => [
      { buckets: ['online', 'amazon', 'flipkart', 'myntra', 'cleartrip'], rate: 5, cap: 2000 },
      { buckets: ['store'], rate: 1, cap: 2000 },
    ],
  },
  {
    slug: 'axis-flipkart', name: 'Flipkart Axis Bank Credit Card', aliases: ['Flipkart Axis', 'Axis Flipkart', 'Flipkart Axis Bank'],
    fee: 500, currency: 'statement cashback',
    source: 'https://www.axis.bank.in/cards/credit-card/flipkart-axisbank-credit-card', checked: '2026-11-30',
    rules: () => [
      { buckets: ['flipkart'], rate: 5, cap: 4000, months: 3 },
      { buckets: ['cleartrip'], rate: 5, cap: 4000, months: 3 },
      { buckets: ['myntra'], rate: 7.5, cap: 4000, months: 3 },
      { buckets: ['amazon', 'online', 'store'], rate: 1 },
    ],
  },
  {
    slug: 'icici-amazon-pay', name: 'Amazon Pay ICICI Bank Credit Card', aliases: ['Amazon Pay ICICI', 'ICICI Amazon Pay'],
    fee: 0, currency: 'Amazon Pay balance',
    source: 'https://www.icici.bank.in/about-us/news-room/2025/amazon-pay-and-icici-bank-renew-partnership-enhance-indias-most-adopted-co-branded-credit-card',
    checked: '2026-11-30',
    rules: prime => [
      { buckets: ['amazon'], rate: prime ? 5 : 3 },
      { buckets: ['online', 'store', 'flipkart', 'myntra', 'cleartrip'], rate: 1 },
    ],
  },
]

export function rankCashback(budget: CashbackBudget, prime: boolean, maxFee: number, wallet?: readonly string[]) {
  const owned = wallet?.map(walletProductKey)
  const amounts = cashbackBuckets.map(({ key }) => budget[key])
  if (amounts.some(amount => !Number.isSafeInteger(amount) || amount < 0) ||
    amounts.reduce((sum, amount) => sum + amount, 0) > 500_000) return []
  return products
    .filter(card => card.fee <= maxFee && (!owned || [card.name, ...card.aliases].some(name => owned.includes(walletProductKey(name)))))
    .map(({ rules, ...card }) => {
      const lines = rules(prime).map(rule => {
        const months = rule.months ?? 1
        const spend = rule.buckets.reduce((sum, key) => sum + budget[key], 0)
        const value = Math.min(spend * months * rule.rate / 100, rule.cap ?? Infinity) * (12 / months)
        return { ...rule, value }
      })
      const gross = lines.reduce((sum, line) => sum + line.value, 0)
      return { ...card, lines, gross, net: gross - card.fee }
    })
    .sort((a, b) => b.net - a.net || a.fee - b.fee || a.name.localeCompare(b.name))
}
