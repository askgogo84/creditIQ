import { calculateAnnualValue, DEFAULT_SPEND_MIX } from './engine'
import { isFieldUnverified } from './data/unverified-cards'
import type { CreditCard, UserSpendProfile } from './types'

export const CASHBACK_CATEGORIES = DEFAULT_SPEND_MIX.filter(entry => entry.field)

export function estimateCashback(card: CreditCard, spend: UserSpendProfile, allocation: 'default' | 'provided') {
  if (!card.active || card.reward_currency !== 'cashback' || !card.last_verified) return null
  const fields = ['base_reward_rate', 'annual_fee_inr', 'joining_fee_inr'] as const
  if (fields.some(field => !Number.isFinite(card[field]) || isFieldUnverified(card.slug, field)) ||
    isFieldUnverified(card.slug, 'reward_currency')) return null

  const rules = card.category_rewards.filter(rule => rule.unit === 'percent' &&
    CASHBACK_CATEGORIES.some(category => category.bucket === rule.category) && Number.isFinite(rule.rate) && rule.rate >= 0)
  return calculateAnnualValue({
    ...card,
    category_rewards: rules,
    redemption_options: [],
    fee_waiver_spend_inr: undefined,
    welcome_benefit_inr: 0,
  }, spend, { basis: 'cash-only', spendAllocation: allocation })
}
