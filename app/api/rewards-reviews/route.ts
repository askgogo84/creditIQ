import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api-auth'
import { deleteReview, newReview } from '@/lib/rewards-expert'
import { expertReviewEnabled, expertReviewStore, REWARD_REVIEW_COLUMNS } from '@/lib/rewards-expert-store'
import { findPublicCard, getPublicCatalogue } from '@/lib/public-catalogue'

export const dynamic = 'force-dynamic'
const privateResponse = { headers: { 'Cache-Control': 'no-store' } }

export async function GET(request: NextRequest) {
  const gate = await requireAuth(request)
  if (!gate.ok) return gate.res
  const enabled = expertReviewEnabled()
  const store = expertReviewStore()
  const result = await store?.select(REWARD_REVIEW_COLUMNS).eq('user_id', gate.userId)
    .order('created_at', { ascending: false }).limit(20)
  if (!enabled && (!result || result.error?.code === 'PGRST205' || result.error?.code === '42P01')) {
    return NextResponse.json({ enabled, reviews: [] }, privateResponse)
  }
  if (!result || result.error) return NextResponse.json({ error: 'Review requests are unavailable.' }, { status: 503 })
  return NextResponse.json({ enabled, reviews: result.data }, privateResponse)
}

export async function POST(request: NextRequest) {
  const gate = await requireAuth(request)
  if (!gate.ok) return gate.res
  if (!expertReviewEnabled()) return NextResponse.json({ error: 'Expert reviews are currently unavailable.' }, { status: 503 })
  const input = newReview.safeParse(await request.json().catch(() => null))
  if (!input.success) return NextResponse.json({ error: 'Choose a review topic.' }, { status: 400 })
  const supplied = [...new Set(input.data.cards)]
  const catalogue = supplied.length > 0 ? await getPublicCatalogue() : []
  const cards = supplied.map(slug => findPublicCard(catalogue, slug)?.slug)
  if (cards.some(slug => !slug)) return NextResponse.json({ error: 'Choose cards from the CreditIQ catalogue.' }, { status: 400 })
  const result = await expertReviewStore()?.insert({ user_id: gate.userId, topic: input.data.topic, card_slugs: cards })
    .select(REWARD_REVIEW_COLUMNS).single()
  if (result?.error?.code === '23505') return NextResponse.json({ error: 'You already have a pending request.' }, { status: 409 })
  if (!result || result.error) return NextResponse.json({ error: 'Your request could not be saved.' }, { status: 503 })
  return NextResponse.json({ review: result.data }, { ...privateResponse, status: 201 })
}

export async function DELETE(request: NextRequest) {
  const gate = await requireAuth(request)
  if (!gate.ok) return gate.res
  const input = deleteReview.safeParse(await request.json().catch(() => null))
  if (!input.success) return NextResponse.json({ error: 'Choose a review request.' }, { status: 400 })
  const result = await expertReviewStore()?.delete().eq('user_id', gate.userId).eq('id', input.data.id)
    .select('id').maybeSingle()
  if (!result || result.error) return NextResponse.json({ error: 'Your request could not be removed.' }, { status: 503 })
  if (!result.data) return NextResponse.json({ error: 'Review request unavailable.' }, { status: 404 })
  return NextResponse.json({ removed: true }, privateResponse)
}
