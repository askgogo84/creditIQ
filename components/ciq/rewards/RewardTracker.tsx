'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { CalendarDays, Plus } from 'lucide-react'
import { CARD_ISSUER_COMPARISON } from '@/lib/data/card-issuer-comparison'
import {
  actionInput, daysUntil, displayRewardDate, formatRewardRupees, indiaToday, isSpendTarget, rewardCalendarEvent,
  rewardDate, rewardKinds, rewardUrgency, statementRewardExpiries, walletProductName,
  type RewardAction, type RewardKind, type RewardsWalletCard,
} from '@/lib/rewards-workspace'
import { useRewardActions } from './useRewardActions'

const inputClass = 'block min-h-11 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2'
const buttonClass = 'approved-secondary min-h-11'
type Filter = 'open' | 'complete'
type Draft = { kind: RewardKind; label: string; date: string; amount: string; target: string; notify: boolean }
const blank: Draft = { kind: 'bill', label: '', date: '', amount: '', target: '', notify: false }
const amountOf = (value: string) => value === '' ? null : Number(value)

function downloadCalendar(row: RewardAction) {
  const url = URL.createObjectURL(new Blob([rewardCalendarEvent(row, new Date())], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'creditiq-reward-date.ics'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function RewardTracker({ wallet }: { wallet: RewardsWalletCard[] | null }) {
  const actions = useRewardActions()
  const [filter, setFilter] = useState<Filter>('open')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [editing, setEditing] = useState<RewardAction | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [working, setWorking] = useState(false)
  const [feedback, setFeedback] = useState<{ error?: string; message?: string }>({})
  const editor = useRef<HTMLHeadingElement>(null)
  const pending = useRef(false)
  const newId = useRef<string | undefined>(undefined)
  const [today] = useState(() => indiaToday(new Date()))

  const rows = actions.rows ?? []
  const visible = rows.filter(row => row.complete === (filter === 'complete'))
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.label.localeCompare(b.label))
  const dueSoon = rows.filter(row => !row.complete && daysUntil(row.due_date, today) <= 30).length
  const statements = wallet && statementRewardExpiries(wallet, today)

  useEffect(() => {
    const id = window.location.hash.slice(1)
    const isReminder = id.startsWith('reminder-') && actions.ready
    const isExpiry = id.startsWith('expiry-') && wallet !== null
    if (isReminder || isExpiry) document.getElementById(id)?.focus()
  }, [actions.ready, wallet])

  function showForm(row?: RewardAction, initial = blank) {
    setFeedback({})
    setEditing(row ?? null)
    setDraft(row ? { kind: row.kind, label: row.label, date: row.due_date,
      amount: row.amount?.toString() ?? '', target: row.target?.toString() ?? '', notify: row.notify } : initial)
    newId.current = row ? undefined : crypto.randomUUID()
    requestAnimationFrame(() => editor.current?.focus())
  }

  async function run(operation: () => Promise<void>, message: string) {
    if (pending.current || !actions.ready) return
    pending.current = true
    setWorking(true)
    setFeedback({})
    try {
      await operation()
      setFeedback({ message })
    } catch (error) {
      setFeedback({ error: error instanceof Error ? error.message : 'Your changes could not be saved.' })
    } finally {
      pending.current = false
      setWorking(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft) return
    const parsed = actionInput.safeParse({
      kind: draft.kind, label: draft.label, due_date: draft.date,
      amount: isSpendTarget(draft.kind) ? amountOf(draft.amount) ?? 0 : amountOf(draft.amount),
      target: isSpendTarget(draft.kind) ? amountOf(draft.target) : null,
      notify: draft.notify,
    })
    if (!parsed.success) {
      setFeedback({ error: 'Enter a short label without account or card numbers, a valid date and whole amounts.' })
      return
    }
    const id = newId.current
    void run(async () => {
      if (editing) await actions.update(editing, parsed.data)
      else if (id) await actions.create(parsed.data, id)
      if (!editing) setFilter('open')
      setDraft(null)
    }, editing ? 'Reminder updated.' : 'Reminder added.')
  }

  return (
    <section id="dates" aria-labelledby="dates-title" className="ciq-reward-panel scroll-mt-24">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="dates-title">Dates and targets</h2>
          <p>{actions.ready ? dueSoon + ' due within 30 days or past due' : 'Bill dates, spend milestones, fee waivers and points expiry'}</p>
        </div>
        <button type="button" className="approved-primary min-h-11" onClick={() => showForm()}
          disabled={!actions.ready || working || actions.atLimit}><Plus size={16} /> Add reminder</button>
      </header>

      {actions.error && <p role="alert">{actions.error} <button type="button" className={buttonClass} onClick={() => void actions.load()}>Retry</button></p>}
      {!actions.ready && !actions.error && <p role="status">Loading your reminders…</p>}
      {actions.atLimit && <p>Showing the first 500 reminders. Delete old reminders to see later dates.</p>}
      {feedback.error && <p role="alert">{feedback.error} <button type="button" className={buttonClass}
        disabled={working} onClick={() => { setDraft(null); setDeleting(null); setFeedback({}); void actions.load() }}>Reload reminders</button></p>}
      <p role="status" className={feedback.message ? '' : 'sr-only'}>{feedback.message}</p>

      {draft && <form className="ciq-reward-form" onSubmit={submit}>
        <h3 ref={editor} tabIndex={-1}>{editing ? 'Edit reminder' : 'New reminder'}</h3>
        <fieldset disabled={working || !actions.ready} className="grid gap-3">
          <legend className="sr-only">Reminder details</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Type<select className={inputClass} value={draft.kind} onChange={event =>
              setDraft({ ...draft, kind: event.target.value as RewardKind, amount: '', target: '' })}>
              {Object.entries(rewardKinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></label>
            <label>Label<input className={inputClass} value={draft.label} required maxLength={80}
              placeholder="e.g. Axis renewal" onChange={event => setDraft({ ...draft, label: event.target.value })} /></label>
            <label>{draft.kind === 'expiry' ? 'Expiry date' : 'Due date'}<input className={inputClass} type="date"
              min="2000-01-01" max="2099-12-31" required value={draft.date}
              onChange={event => setDraft({ ...draft, date: event.target.value })} /></label>
            <label>{draft.kind === 'expiry' ? 'Points expiring (optional)' : draft.kind === 'bill' ? 'Statement amount (₹, optional)' : 'Eligible spend so far (₹)'}
              <input className={inputClass} type="number" min={0} max={100000000} step={1}
                value={draft.amount} onChange={event => setDraft({ ...draft, amount: event.target.value })} /></label>
            {isSpendTarget(draft.kind) && <label>Spend target (₹)<input className={inputClass} type="number"
              required min={1} max={100000000} step={1} value={draft.target} onChange={event => setDraft({ ...draft, target: event.target.value })} /></label>}
          </div>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={draft.notify} onChange={event => setDraft({ ...draft, notify: event.target.checked })} />
            Notify me in CreditIQ as this date approaches
          </label>
          {draft.kind === 'waiver' && <div>
            <p>Use your issuer’s eligible spend and anniversary date.</p>
            <div className="flex flex-wrap gap-2">
              {CARD_ISSUER_COMPARISON.map(card => <button type="button" key={card.slug} className={buttonClass}
                onClick={() => setDraft({ ...draft, label: card.name, target: String(card.annualFeeWaiverSpendInr) })}>
                {card.name} · {formatRewardRupees(card.annualFeeWaiverSpendInr)}
              </button>)}
            </div>
            <p className="text-sm">Published terms and dates are on the <Link href="/compare?cards=hdfc-infinia%2Caxis-magnus" className="underline">card comparison</Link>.</p>
          </div>}
          {draft.kind === 'milestone' && <div>
            <button type="button" className={buttonClass} onClick={() =>
              setDraft({ ...draft, label: 'HDFC Millennia quarterly milestone', target: '100000' })}>
              HDFC Millennia · {formatRewardRupees(100000)}
            </button>
            <p className="text-sm">Enter the end date of the calendar quarter you’re tracking. <a href="https://www.hdfc.bank.in/credit-cards/millennia-credit-card" target="_blank" rel="noreferrer" className="underline">Issuer milestone terms</a></p>
          </div>}
          <div className="flex flex-wrap gap-2">
            <button className="approved-primary min-h-11" type="submit">{working ? 'Saving…' : 'Save reminder'}</button>
            <button className={buttonClass} type="button" onClick={() => { setDraft(null); setFeedback({}) }}>Cancel</button>
          </div>
        </fieldset>
      </form>}

      {actions.ready && <>
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Show reminders">
          <button type="button" className={buttonClass} aria-pressed={filter === 'open'} onClick={() => setFilter('open')}>Open</button>
          <button type="button" className={buttonClass} aria-pressed={filter === 'complete'} onClick={() => setFilter('complete')}>Completed</button>
        </div>
        {visible.length === 0 && <p>{filter === 'open' ? 'No open reminders. Add one when you have a date or target to track.' : 'No completed reminders yet.'}</p>}
        <ul className="divide-y divide-[var(--line)]">
          {visible.map(row => <li key={row.id} id={'reminder-' + row.id} tabIndex={-1} className="grid scroll-mt-24 gap-2 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h3 className="break-all sm:break-words">{row.label}</h3>
              <span className="text-sm">{row.complete ? 'Completed' : rewardUrgency(row.due_date, today, row.kind)}</span>
            </div>
            <div className="text-sm">{rewardKinds[row.kind]} · <time dateTime={row.due_date}>{displayRewardDate(row.due_date)}</time> · Self-entered</div>
            {row.notify && !row.complete && <p className="text-sm">CreditIQ alerts on</p>}
            {row.target !== null && row.amount !== null && <div>
              <progress aria-label={row.label + ' eligible spend progress'} value={Math.min(row.amount, row.target)} max={row.target} className="w-full" />
              <p>{formatRewardRupees(row.amount)} of {formatRewardRupees(row.target)} · {row.amount >= row.target ? 'Target reached based on your entries' : formatRewardRupees(row.target - row.amount) + ' to go'}</p>
            </div>}
            {row.target === null && row.amount !== null && <div>
              {row.kind === 'bill' ? formatRewardRupees(row.amount) : row.amount.toLocaleString('en-IN') + ' points'}
            </div>}
            {deleting === row.id ? <div className="flex flex-wrap items-center gap-2">
              <span>Delete this reminder?</span>
              <button type="button" className={buttonClass} disabled={working} onClick={() =>
                void run(async () => { await actions.remove(row); setDeleting(null); if (editing?.id === row.id) setDraft(null) }, 'Reminder deleted.')}>Confirm delete</button>
              <button type="button" className={buttonClass} disabled={working} onClick={() => setDeleting(null)}>Keep reminder</button>
            </div> : <div className="flex flex-wrap gap-2">
              <button type="button" className={buttonClass} disabled={working} onClick={() =>
                void run(() => actions.update(row, { complete: !row.complete }), row.complete ? 'Reminder reopened.' : 'Reminder completed.')}>
                {row.complete ? 'Reopen' : 'Mark complete'}</button>
              <button type="button" className={buttonClass} disabled={working} onClick={() => showForm(row)}>Edit</button>
              {!row.complete && <button type="button" className={buttonClass} onClick={() => downloadCalendar(row)}><CalendarDays size={15} /> Calendar file</button>}
              <button type="button" className={buttonClass} disabled={working} onClick={() => setDeleting(row.id)}>Delete</button>
            </div>}
          </li>)}
        </ul>
        <p className="text-sm">Enabled alerts appear in the CreditIQ notification inbox. Use the calendar file to set alerts in a calendar app.</p>
      </>}

      <div className="mt-4 border-t border-[var(--line)] pt-4">
        <h3>Expiries from statements</h3>
        {wallet === null && <p>Statement dates are unavailable while your wallet is loading or could not be read.</p>}
        {statements?.length === 0 && <p>No expiry dates in the next 90 days or already passed were found in your saved statements.</p>}
        <ul>
          {statements?.map(({ card, expiry }) => <li key={card.id} id={'expiry-' + card.id} tabIndex={-1} className="flex scroll-mt-24 flex-wrap items-center justify-between gap-2 py-2">
            <div><strong>{walletProductName(card)}</strong> · <time dateTime={expiry}>{displayRewardDate(expiry)}</time>
              <p className="text-sm">From a saved statement{rewardDate.safeParse(card.statement_date).success && card.statement_date ? ' dated ' + displayRewardDate(card.statement_date) : ''} · {rewardUrgency(expiry, today, 'expiry')}. Confirm the current expiry with your issuer.</p></div>
            <button type="button" className={buttonClass} disabled={!actions.ready || actions.atLimit || working}
              onClick={() => showForm(undefined, { ...blank, kind: 'expiry', label: walletProductName(card).slice(0, 80), date: expiry })}>Add expiry reminder</button>
          </li>)}
        </ul>
        <Link className="underline" href="/wallet">Open wallet</Link>
      </div>
    </section>
  )
}
