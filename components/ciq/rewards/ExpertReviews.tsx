'use client'

import { useEffect, useState } from 'react'
import { authedFetch } from '@/lib/authed-fetch'
import { SEED_CARDS } from '@/lib/data/seed-cards'
import { canonicalCardSlug } from '@/lib/catalogue-routes'
import { walletProductKey } from '@/lib/rewards-workspace'
import { type ExpertReview, type ReviewTopic, reviewTopics } from '@/lib/rewards-expert'

export function ExpertReviews({ walletNames }: { walletNames: string[] }) {
  const [reviews, setReviews] = useState<ExpertReview[] | null>(null)
  const [enabled, setEnabled] = useState(false)
  const [topic, setTopic] = useState<ReviewTopic>('portfolio')
  const [chosen, setChosen] = useState<string[]>([])
  const [removing, setRemoving] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const names = new Set(walletNames.map(walletProductKey))
  const cards = [...new Map(SEED_CARDS.filter(card => names.has(walletProductKey(card.name)))
    .map(card => [canonicalCardSlug(card.slug), card.name])).entries()]

  useEffect(() => {
    const controller = new AbortController()
    void authedFetch('/api/rewards-reviews', { signal: controller.signal }).then(async res => {
      if (!res.ok) throw new Error()
      const data = await res.json()
      if (controller.signal.aborted) return
      setReviews(data.reviews)
      setEnabled(data.enabled)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Could not load expert reviews.')
    })
    return () => controller.abort()
  }, [reload])

  async function change(method: 'POST' | 'DELETE', id?: string) {
    setBusy(true)
    setError('')
    try {
      const res = await authedFetch('/api/rewards-reviews', {
        method, body: JSON.stringify(id ? { id } : { topic, cards: chosen }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not update the request.')
      setReviews(current => id ? (current ?? []).filter(review => review.id !== id) : [data.review, ...(current ?? [])])
      setRemoving(null)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not update the request.')
    } finally {
      setBusy(false)
    }
  }

  if (!enabled && !reviews?.length && !error) return null
  return <section className="ciq-reward-panel" aria-labelledby="expert-review-title">
    <h2 id="expert-review-title">Ask for a rewards review</h2>
    {error && <p role="alert">{error} <button type="button" className="approved-secondary min-h-11"
      onClick={() => { setError(''); setReload(reload + 1) }}>Retry</button></p>}
    {enabled && <form className="ciq-reward-form grid gap-2" onSubmit={event => { event.preventDefault(); void change('POST') }}>
      <p>Send a topic and the public card names you choose to the CreditIQ team. Replies appear here.</p>
      <label htmlFor="expert-review-topic">Topic</label>
      <select id="expert-review-topic" value={topic} onChange={event => setTopic(event.target.value as ReviewTopic)}>
        {Object.entries(reviewTopics).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      {cards.length > 0 && <fieldset className="grid gap-2">
        <legend>Optional cards to share (up to four)</legend>
        {cards.map(([slug, name]) => <label key={slug} className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={chosen.includes(slug)} disabled={busy || (chosen.length >= 4 && !chosen.includes(slug))}
            onChange={event => setChosen(current => event.target.checked ? [...current, slug] : current.filter(item => item !== slug))} />
          {name}
        </label>)}
      </fieldset>}
      <button type="submit" className="approved-primary min-h-11"
        disabled={busy || reviews === null || reviews.some(review => review.status === 'requested')}>Request a review</button>
    </form>}
    <ul className="divide-y divide-[var(--line)]">
      {reviews?.map(review => <li key={review.id} className="grid gap-1 py-3">
        <h3>{reviewTopics[review.topic]}</h3>
        <p>{review.status === 'requested' ? 'Awaiting reply' : 'CreditIQ reply'}</p>
        {review.response && <p className="whitespace-pre-wrap break-words">{review.response}</p>}
        {removing === review.id ? <div className="flex flex-wrap gap-2">
          <button type="button" className="approved-secondary min-h-11" disabled={busy}
            onClick={() => void change('DELETE', review.id)}>Confirm removal</button>
          <button type="button" className="approved-secondary min-h-11" disabled={busy} onClick={() => setRemoving(null)}>Keep request</button>
        </div> : <button type="button" className="approved-secondary min-h-11 justify-self-start" disabled={busy}
          onClick={() => setRemoving(review.id)}>Remove request</button>}
      </li>)}
    </ul>
  </section>
}
