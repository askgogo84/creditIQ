import { cashbackBuckets, type CashbackBudget } from './rewards-cashback'
import { rewardDate } from './rewards-workspace'

export const spendCsvMaxBytes = 250_000
const maxRows = 5000
const categories = [...cashbackBuckets.map(bucket => bucket.key), 'excluded'] as const
type Category = (typeof categories)[number]
type Totals = Record<Category, number>

export type SpendMonth = { month: string; count: number; paise: Totals }

function newTotals() {
  return Object.fromEntries(categories.map(category => [category, 0])) as Totals
}

// This import accepts a narrow CSV format. Fields may be individually quoted.
// The three supported columns contain no commas or line breaks.
function splitFields(line: string) {
  return line.split(',').map(field => {
    const value = field.trim()
    return value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1).trim() : value
  })
}

function toPaise(value: string) {
  if (!/^-?\d{1,8}(?:\.\d{1,2})?$/.test(value)) return null
  const [whole, fraction = ''] = value.replace(/^-/, '').split('.')
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return value.startsWith('-') ? -paise : paise
}

export function parseSpendCsv(text: string): SpendMonth[] {
  if (new TextEncoder().encode(text).length > spendCsvMaxBytes) throw new Error('Choose a CSV under 250 KB.')
  const [header, ...lines] = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/)
  const columns = splitFields(header).map(field => field.toLowerCase())
  if (columns.join(',') !== 'date,amount,category') {
    throw new Error('Use exactly these columns in order: date,amount,category.')
  }
  if (!lines.length || lines.length > maxRows) throw new Error('Include between 1 and 5,000 transaction rows.')

  const months = new Map<string, SpendMonth>()
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue
    const fields = splitFields(line)
    const [date, value, category] = fields
    if (fields.length !== 3 || !rewardDate.safeParse(date).success ||
      !categories.includes(category as Category)) throw new Error('Check the date and category on row ' + (index + 2) + '.')
    const paise = toPaise(value)
    if (paise === null) throw new Error('Use a plain rupee amount on row ' + (index + 2) + '.')

    const month = date.slice(0, 7)
    const summary = months.get(month) ?? { month, count: 0, paise: newTotals() }
    summary.count++
    summary.paise[category as Category] += paise
    months.set(month, summary)
  }
  if (!months.size) throw new Error('The CSV contains no transactions.')
  return [...months.values()].sort((a, b) => b.month.localeCompare(a.month))
}

export function monthCashbackBudget(month: SpendMonth): CashbackBudget {
  return Object.fromEntries(cashbackBuckets.map(({ key }) => [key, Math.max(0, Math.floor(month.paise[key] / 100))])) as CashbackBudget
}
