import { createClient } from '@supabase/supabase-js'

export function expertReviewStore() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { persistSession: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  }).from('rewards_expert_reviews')
}

export const REWARD_REVIEW_COLUMNS = 'id,topic,card_slugs,status,created_at,replied_at,response'
export const expertReviewEnabled = () => process.env.REWARDS_EXPERT_REVIEW_ENABLED === 'true'
