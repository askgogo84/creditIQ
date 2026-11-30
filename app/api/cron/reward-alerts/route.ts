import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { requireAdminOrCron } from '@/lib/admin-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const denied = await requireAdminOrCron(request)
  if (denied) return denied

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json({ error: 'Alert storage unavailable' }, { status: 503 })
  const db = createClient(url, key, {
    auth: { persistSession: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  })
  const { data, error } = await db.rpc('enqueue_reward_alerts')
  if (error) {
    console.error('Reward alert enqueue failed', { code: error.code })
    return NextResponse.json({ error: 'Alerts could not be generated' }, { status: 503 })
  }
  return NextResponse.json({ created: data })
}
