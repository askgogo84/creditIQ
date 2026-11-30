'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import Link from 'next/link'
import { z } from 'zod'
import { PageHeader } from '@/components/ciq/PageHeader'
import { displayRewardDate, indiaToday, rewardDate, rewardUrgency } from '@/lib/rewards-workspace'
import '../rewards/rewards.css'

const programmes = [
  ['krisflyer', 'Singapore Airlines KrisFlyer', 'Airline', 'https://www.singaporeair.com/en_UK/in/ppsclub-krisflyer/'],
  ['air-india-fr', 'Air India Maharaja Club', 'Airline', 'https://www.airindia.com/in/en/maharaja-club.html'],
  ['6e-rewards', 'IndiGo 6E Rewards', 'Airline', 'https://www.goindigo.in/6e-rewards.html'],
  ['turkish-miles', 'Turkish Airlines Miles&Smiles', 'Airline', 'https://www.turkishairlines.com/en-in/miles-and-smiles/'],
  ['emirates-skywards', 'Emirates Skywards', 'Airline', 'https://www.emirates.com/in/english/skywards/'],
  ['etihad-guest', 'Etihad Guest', 'Airline', 'https://www.etihad.com/en-in/etihad-guest/'],
  ['british-avios', 'The British Airways Club', 'Airline', 'https://www.britishairways.com/content/the-british-airways-club'],
  ['vistara-cv', 'Club Vistara (legacy balance)', 'Airline', 'https://www.airindia.com/in/en/maharaja-club/faqs.html'],
  ['marriott-bonvoy', 'Marriott Bonvoy', 'Hotel', 'https://www.marriott.com/loyalty.mi'],
  ['ihg-rewards', 'IHG One Rewards', 'Hotel', 'https://www.ihg.com/onerewards/content/in/en/home'],
  ['hilton-honors', 'Hilton Honors', 'Hotel', 'https://www.hilton.com/en/hilton-honors/'],
  ['taj-innercircle', 'Taj InnerCircle / NeuPass', 'Hotel', 'https://www.tajhotels.com/en-in/taj-innercircle/faqs'],
] as const

const rowSchema = z.looseObject({
  id: z.string(),
  programId: z.string(),
  balance: z.number().int().nonnegative(),
  lastUpdated: z.string(),
  expiryDate: z.string().optional(),
})
const rowsSchema = z.array(rowSchema)
type Balance = z.infer<typeof rowSchema>
type Form = { programme: string; points: string; expiry: string }
const blank: Form = { programme: '', points: '', expiry: '' }

export default function LoyaltyTracker() {
  const [storageKey, setStorageKey] = useState('')
  const [balances, setBalances] = useState<Balance[] | null>(null)
  const [form, setForm] = useState<Form | null>(null)
  const [confirmation, setConfirmation] = useState('')
  const [feedback, setFeedback] = useState<{ error?: string; message?: string }>({})
  const [today] = useState(() => indiaToday(new Date()))

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const client = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
        const { data } = await client.auth.getUser()
        if (!active) return
        if (!data.user) {
          setFeedback({ error: 'Sign in again to access your saved loyalty balances.' })
          return
        }
        const key = 'loyalty_' + data.user.id
        const stored = rowsSchema.parse(JSON.parse(localStorage.getItem(key) ?? '[]'))
        setStorageKey(key)
        setBalances(stored)
      } catch {
        if (active) setFeedback({ error: 'Saved balances could not be read on this device.' })
      }
    }
    void load()
    return () => { active = false }
  }, [])

  function persist(transform: (current: Balance[]) => Balance[], message: string) {
    if (!storageKey) return
    try {
      const current = rowsSchema.parse(JSON.parse(localStorage.getItem(storageKey) ?? '[]'))
      const updated = transform(current)
      localStorage.setItem(storageKey, JSON.stringify(updated))
      setBalances(updated)
      setForm(null)
      setConfirmation('')
      setFeedback({ message })
    } catch {
      setFeedback({ error: 'The change could not be saved on this device.' })
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form) return
    const points = Number(form.points)
    if (!programmes.some(([id]) => id === form.programme) || !form.points || !Number.isSafeInteger(points) || points < 0 ||
      (form.expiry && !rewardDate.safeParse(form.expiry).success)) {
      setFeedback({ error: 'Choose a programme, enter a whole balance, and check the optional expiry date.' })
      return
    }
    persist(current => {
      const old = current.find(row => row.programId === form.programme)
      const balance = { ...old, id: old?.id ?? crypto.randomUUID(), programId: form.programme,
        lastUpdated: new Date().toISOString(), balance: points, expiryDate: form.expiry || undefined }
      return [...current.filter(row => row.programId !== form.programme), balance]
    }, 'Loyalty balance saved.')
  }

  return (
    <main className="ciq-product-page ciq-rewards">
      <PageHeader title="Loyalty balances" subtitle="Keep airline miles and hotel points visible in their own programmes." />
      <section className="ciq-reward-panel" aria-labelledby="loyalty-title">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 id="loyalty-title">Your programmes</h2>
          <button type="button" className="approved-primary min-h-11" disabled={!storageKey}
            onClick={() => { setForm(blank); setFeedback({}) }}>Add programme</button>
        </div>
        <p>Balances you enter are kept in this browser. Use the date shown by your programme if it provides one.</p>
        {feedback.error && <p role="alert">{feedback.error} <Link href="/login?next=%2Floyalty-tracker" className="underline">Sign in</Link></p>}
        {feedback.message && <p role="status">{feedback.message}</p>}
        {!balances && !feedback.error && <p role="status">Loading your balances…</p>}
        {balances?.length === 0 && <p>You haven’t added any loyalty programmes yet.</p>}
        {form && <form onSubmit={save} className="ciq-reward-form grid gap-3">
          <label>Programme<select required value={form.programme} onChange={event => {
            const programme = event.target.value
            const saved = balances?.find(row => row.programId === programme)
            setForm({ programme, points: saved?.balance.toString() ?? '', expiry: saved?.expiryDate ?? '' })
          }}>
            <option value="">Choose a programme</option>
            {programmes.filter(([id]) => id !== 'vistara-cv' || form.programme === id)
              .map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Points or miles<input type="number" min={0} step={1} required value={form.points}
              onChange={event => setForm({ ...form, points: event.target.value })} /></label>
            <label>Expiry date (optional)<input type="date" min="2000-01-01" max="2099-12-31" value={form.expiry}
              onChange={event => setForm({ ...form, expiry: event.target.value })} /></label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="approved-primary min-h-11">Save balance</button>
            <button type="button" className="approved-secondary min-h-11" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>}
        <ul className="grid gap-3 md:grid-cols-2">
          {balances?.map(row => {
            const programme = programmes.find(([id]) => id === row.programId)
            const date = rewardDate.safeParse(row.expiryDate)
            return <li className="ciq-reward-result" key={row.id}>
              <h3>{programme?.[1] ?? 'Saved loyalty programme'}</h3>
              <strong>{row.balance.toLocaleString('en-IN')} {programme?.[2] === 'Airline' ? 'points or miles' : 'points'}</strong>
              <p className="text-sm">Self-entered · {date.success ? <><time dateTime={date.data}>{displayRewardDate(date.data)}</time>
                  {' · ' + rewardUrgency(date.data, today, 'expiry')}</> : 'Expiry date unavailable'}</p>
              {row.programId === 'vistara-cv' && <p className="text-sm">Check whether this balance moved to Maharaja Club before recording it there.</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {programme && <>
                  <a href={programme[3]} target="_blank" rel="noreferrer" className="approved-secondary min-h-11">Programme website</a>
                  <button type="button" className="approved-secondary min-h-11" onClick={() => {
                    setForm({ programme: row.programId, points: row.balance.toString(), expiry: date.success ? date.data : '' })
                    requestAnimationFrame(() => document.querySelector<HTMLSelectElement>('.ciq-reward-form select')?.focus())
                  }}>Edit balance</button>
                </>}
                {confirmation === row.id ? <>
                  <button type="button" className="approved-secondary min-h-11" onClick={() =>
                    persist(current => current.filter(item => item.id !== row.id), 'Balance removed from this device.')}>Confirm removal</button>
                  <button type="button" className="approved-secondary min-h-11" onClick={() => setConfirmation('')}>Keep balance</button>
                </> : <button type="button" className="approved-secondary min-h-11" onClick={() => setConfirmation(row.id)}>Remove</button>}
              </div>
            </li>
          })}
        </ul>
        <Link aria-label="Set a synced points expiry reminder" href="/rewards#dates" className="underline">Set a synced expiry reminder</Link>
      </section>
    </main>
  )
}
