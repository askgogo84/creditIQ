import { z } from 'zod'

export const reviewTopics = {
  portfolio: 'Review my card portfolio',
  milestones: 'Understand rewards and milestones',
  redemption: 'Review redemption options',
} as const

export const newReview = z.strictObject({
  topic: z.enum(['portfolio', 'milestones', 'redemption']),
  cards: z.array(z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).max(4).default([]),
})
export const deleteReview = z.strictObject({ id: z.uuid() })
export const expertReply = z.strictObject({ id: z.uuid(), response: z.string().trim().min(1).max(2000) })

export type ReviewTopic = z.infer<typeof newReview>['topic']
export type ExpertReview = {
  id: string
  topic: ReviewTopic
  card_slugs: string[]
  status: 'requested' | 'replied'
  created_at: string
  replied_at: string | null
  response: string | null
}
