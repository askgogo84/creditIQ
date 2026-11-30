import { z } from 'zod'

export const rewardKinds = {
  bill: 'Bill due',
  waiver: 'Annual fee waiver',
  milestone: 'Spend milestone',
  expiry: 'Points expiry',
} as const

export type RewardKind = keyof typeof rewardKinds

const maxAmount = 100_000_000
export const rewardDate = z.iso.date().refine(date => date >= '2000-01-01' && date <= '2099-12-31')
export const actionInput = z.strictObject({
  kind: z.enum(['bill', 'waiver', 'milestone', 'expiry']),
  label: z.string().trim().min(1).max(80).refine(label => !/[\u0000-\u001f\u007f]|(?:[0-9][ -]*){12,}/.test(label)),
  due_date: rewardDate,
  amount: z.number().int().min(0).max(maxAmount).nullable(),
  target: z.number().int().min(1).max(maxAmount).nullable(),
  notify: z.boolean().default(false),
}).refine(({ kind, amount, target }) =>
  isSpendTarget(kind) ? amount !== null && target !== null : target === null)

export type ActionInput = z.infer<typeof actionInput>
export type RewardAction = ActionInput & { id: string; complete: boolean; revision: number }

export function isSpendTarget(kind: RewardKind) {
  return kind === 'waiver' || kind === 'milestone'
}

export function indiaToday(now: Date) {
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now)
  const value = (type: string) => parts.find(part => part.type === type)?.value
  return [value('year'), value('month'), value('day')].join('-')
}

export function daysUntil(date: string, today: string) {
  return (Date.parse(date) - Date.parse(today)) / 86_400_000
}

export function rewardUrgency(date: string, today: string, kind: RewardKind) {
  const days = daysUntil(date, today)
  if (days < 0) return kind === 'expiry' ? 'Recorded expiry passed' : 'Past due'
  if (!days) return 'Today'
  return days === 1 ? 'Tomorrow' : 'In ' + days + ' days'
}

export function displayRewardDate(date: string) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date))
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export function formatRewardRupees(amount: number) {
  return rupees.format(amount)
}

export function rewardCalendarEvent(action: Pick<RewardAction, 'id' | 'kind' | 'label' | 'due_date'>, now: Date) {
  const label = (rewardKinds[action.kind] + ' · ' + action.label).replace(/[\\;,]/g, '\\$&').replace(/[\r\n]/g, ' ')
  const fold = (line: string) => {
    const encoder = new TextEncoder()
    let result = ''
    let column = 0
    for (const char of line) {
      const size = encoder.encode(char).length
      if (column + size > 75) {
        result += '\r\n '
        column = 1
      }
      result += char
      column += size
    }
    return result
  }
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CreditIQ//Rewards//EN', 'BEGIN:VEVENT',
    'UID:' + action.id + '@creditiq.app',
    'DTSTAMP:' + now.toISOString().replace(/[-:]|\.\d{3}/g, ''),
    'DTSTART;VALUE=DATE:' + action.due_date.replaceAll('-', ''),
    'SUMMARY:' + label,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n')
}

export function walletProductKey(name: string) {
  return name.toLowerCase().replace(/\b(?:bank|credit|card)\b/g, ' ').replace(/[^a-z0-9]/g, '')
}

export type RewardsWalletCard = {
  id: string
  bank: string
  card_name?: string | null
  cardName?: string | null
  points_expiry?: string | null
  statement_date?: string | null
  source: 'statement' | 'manual'
}

export function walletProductName(card: RewardsWalletCard) {
  return card.card_name || card.cardName || card.bank
}

export function statementRewardExpiries(wallet: readonly RewardsWalletCard[], today: string) {
  return wallet.flatMap(card => {
    const expiry = rewardDate.safeParse(card.points_expiry)
    return card.source === 'statement' && expiry.success && daysUntil(expiry.data, today) <= 90
      ? [{ card, expiry: expiry.data }]
      : []
  }).sort((a, b) => a.expiry.localeCompare(b.expiry))
}
