'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { authedFetch } from '@/lib/authed-fetch'
import { type ExpertReview, reviewTopics } from '@/lib/rewards-expert'

export default function RewardsReviewQueue() {
  const [reviews, setReviews] = useState<ExpertReview[] | null>(null)
  const [selected, setSelected] = useState<ExpertReview | null>(null)
  const [reply, setReply] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    void authedFetch('/api/admin/rewards-reviews', { signal: controller.signal }).then(async result => {
      if (!result.ok) throw new Error('Could not load the queue. Check your admin sign-in.')
      const data = await result.json()
      if (!controller.signal.aborted) setReviews(data.reviews)
    }).catch(failure => {
      if (!controller.signal.aborted) setError(failure.message)
    })
    return () => controller.abort()
  }, [reload])

  async function submit() {
    if (!selected || !reply.trim() || busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await authedFetch('/api/admin/rewards-reviews', { method: 'PATCH',
        body: JSON.stringify({ id: selected.id, response: reply }) })
      const data = await result.json()
      if (!result.ok) throw new Error(data.error || 'Could not save the reply.')
      setReviews(current => current?.filter(item => item.id !== selected.id) ?? [])
      setSelected(null)
      setReply('')
      setNotice('Reply saved.')
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save the reply.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="mx-auto max-w-3xl px-4 py-10">
    <Link href="/admin" className="underline">Back to admin</Link>
    <h1 className="my-4 text-3xl font-semibold">Rewards review queue</h1>
    <button type="button" className="approved-secondary min-h-11" disabled={busy} onClick={() => { setError(''); setReload(reload + 1) }}>Refresh queue</button>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {reviews && !reviews.length && <p>No pending requests.</p>}
    <ul className="my-3 grid gap-3">
      {reviews?.map(review => <li key={review.id} className="rounded-lg border border-[var(--line)] p-3">
        <p>{reviewTopics[review.topic]}</p>
        <p>{new Date(review.created_at).toLocaleDateString('en-IN')}</p>
        {review.card_slugs.length > 0 && <ul>{review.card_slugs.map(slug =>
          <li key={slug}><Link href={'/card/' + slug} className="underline">{slug}</Link></li>)}</ul>}
        <button type="button" className="approved-secondary min-h-11" disabled={busy}
          onClick={() => { setSelected(review); setReply('') }}>Write reply</button>
      </li>)}
    </ul>
    {selected && <form className="grid gap-3" onSubmit={event => { event.preventDefault(); void submit() }}>
      <label>Reply about {reviewTopics[selected.topic].toLowerCase()}
        <textarea className="block min-h-28 w-full rounded-lg border p-2" required maxLength={2000}
          value={reply} onChange={event => setReply(event.target.value)} /></label>
      <button type="submit" className="approved-primary min-h-11" disabled={busy}>Send private reply</button>
    </form>}
  </main>
}
