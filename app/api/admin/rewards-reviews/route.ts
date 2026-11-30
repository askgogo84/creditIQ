import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { expertReply } from '@/lib/rewards-expert'
import { expertReviewStore, REWARD_REVIEW_COLUMNS } from '@/lib/rewards-expert-store'

export const dynamic = 'force-dynamic'
const privateResponse = { headers: { 'Cache-Control': 'no-store' } }

export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request)
  if (denied) return denied
  const result = await expertReviewStore()?.select(REWARD_REVIEW_COLUMNS).eq('status', 'requested')
    .order('created_at').order('id').limit(100)
  if (!result || result.error) return NextResponse.json({ error: 'The review queue is unavailable.' }, { status: 503 })
  return NextResponse.json({ reviews: result.data }, privateResponse)
}

export async function PATCH(request: NextRequest) {
  const denied = await requireAdmin(request)
  if (denied) return denied
  const input = expertReply.safeParse(await request.json().catch(() => null))
  if (!input.success) return NextResponse.json({ error: 'Enter a reply of up to 2,000 characters.' }, { status: 400 })
  const result = await expertReviewStore()?.update({
    status: 'replied', response: input.data.response, replied_at: new Date().toISOString(),
  }).eq('id', input.data.id).eq('status', 'requested').select('id').maybeSingle()
  if (!result || result.error) return NextResponse.json({ error: 'Your reply could not be saved.' }, { status: 503 })
  if (!result.data) return NextResponse.json({ error: 'This request was removed or answered already.' }, { status: 409 })
  return NextResponse.json({ replied: true }, privateResponse)
}
