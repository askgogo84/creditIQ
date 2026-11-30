'use client'

import { useRef, useState } from 'react'
import { cashbackBuckets, type CashbackBudget } from '@/lib/rewards-cashback'
import { monthCashbackBudget, parseSpendCsv, spendCsvMaxBytes, type SpendMonth } from '@/lib/rewards-spend-import'

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

export function SpendReview({ onApply }: { onApply: (budget: CashbackBudget) => void }) {
  const [months, setMonths] = useState<SpendMonth[]>([])
  const [month, setMonth] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const version = useRef(0)
  const summary = months.find(item => item.month === month)

  async function readFile(file?: File) {
    const attempt = ++version.current
    setMonths([])
    setMonth('')
    setError('')
    setNotice('')
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv') || file.size > spendCsvMaxBytes) {
      setError('Choose a CSV under 250 KB.')
      return
    }
    try {
      const parsed = parseSpendCsv(await file.text())
      if (attempt !== version.current) return
      setMonths(parsed)
      setMonth(parsed[0].month)
    } catch (failure) {
      if (attempt === version.current) setError(failure instanceof Error ? failure.message : 'The CSV could not be read.')
    }
  }

  return <details className="ciq-reward-form">
    <summary className="min-h-11 cursor-pointer py-2 font-semibold">Review transactions from a CSV</summary>
    <p>CreditIQ reads this file in your browser. Include only dates, amounts and categories.</p>
    <p>Use a negative amount for a refund. Allowed categories are {cashbackBuckets.map(bucket => bucket.key).join(', ')} and excluded.</p>
    <pre className="overflow-x-auto text-sm">date,amount,category{'\n'}2026-11-01,850.50,online{'\n'}2026-11-03,-120,online</pre>
    <label className="block">Transactions CSV<input type="file" accept=".csv,text/csv" onChange={event => {
      void readFile(event.target.files?.[0])
      event.target.value = ''
    }} /></label>
    {error && <p role="alert">{error}</p>}
    {summary && <div className="mt-3 space-y-3">
      <label>Statement month<select value={month} onChange={event => { setMonth(event.target.value); setNotice('') }}>
        {months.map(item => <option key={item.month}>{item.month}</option>)}
      </select></label>
      <p>{summary.count} transaction entries · totals after refunds</p>
      <dl className="grid gap-2 sm:grid-cols-2">
        {[...cashbackBuckets, { key: 'excluded', label: 'Excluded spend' } as const].map(bucket =>
          <div key={bucket.key}><dt>{bucket.label}</dt><dd>{rupees.format(summary.paise[bucket.key] / 100)}</dd></div>)}
      </dl>
      <button type="button" className="approved-secondary min-h-11" onClick={() => {
        onApply(monthCashbackBudget(summary))
        setNotice('The selected month is in the cashback comparison. Excluded spend and negative category totals are omitted.')
      }}>Use month in cashback comparison</button>
      <button type="button" className="approved-secondary min-h-11" onClick={() => {
        void readFile()
        setNotice('CSV summary cleared. You can edit any amounts already copied to the cashback comparison.')
      }}>Clear CSV summary</button>
    </div>}
    {notice && <p role="status">{notice}</p>}
  </details>
}
