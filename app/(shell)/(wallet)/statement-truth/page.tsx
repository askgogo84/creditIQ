'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/ciq/PageHeader';
import { authedFetch } from '@/lib/authed-fetch';
import { withRequestTimeout } from '@/lib/request-timeout';
import { formatINRFull } from '@/lib/utils';

type Statement = {
  card_type?: string;
  statement_date?: string;
  points?: { points_earned_this_cycle?: number; closing_balance?: number };
  financials?: { purchases_this_cycle?: number; finance_charges?: number };
};

const sample: Statement = {
  card_type: 'Sample rewards card',
  statement_date: '1 October 2026',
  points: { points_earned_this_cycle: 2250, closing_balance: 14800 },
  financials: { purchases_this_cycle: 45000, finance_charges: 0 },
};

function display(value: number | undefined, currency = false) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 'Unavailable';
  return currency ? formatINRFull(value) : value.toLocaleString('en-IN');
}

export default function StatementTruthPage() {
  const [file, setFile] = useState<File>();
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const [report, setReport] = useState<{ statement: Statement; sample: boolean }>();
  const [error, setError] = useState('');
  const [upgrade, setUpgrade] = useState(false);

  async function analyze() {
    if (!file || busy.current) return;
    setError('');
    setUpgrade(false);
    setReport(undefined);
    busy.current = true;
    setLoading(true);
    try {
      const form = new FormData();
      form.append('statement', file);
      const response = await withRequestTimeout(signal => authedFetch('/api/statement-truth', { method: 'POST', body: form, signal }), 60000);
      if (response.status === 402) {
        setUpgrade(true);
        setError('Real statement analysis is included with CreditIQ Pro.');
        return;
      }
      if (response.status === 401) {
        setError('Your session expired. Sign in again and retry.');
        return;
      }
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.data || typeof payload.data !== 'object' ||
        (!payload.data.points && !payload.data.financials)) {
        setError('We could not read the statement. Try an unlocked PDF and retry.');
        return;
      }
      setReport({ statement: payload.data, sample: false });
    } catch {
      setError('Analysis could not be completed. Please retry.');
    } finally {
      setLoading(false);
      busy.current = false;
    }
  }

  const statement = report?.statement;
  return (
    <div className="ciq-product-page space-y-5 pb-10">
      <PageHeader title="Statement Truth" subtitle="Read statement spending, points and finance charges before deciding what to do next." maxWidth={1100} showTabs={false} />
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
        <label className="block font-semibold" htmlFor="truth-pdf">Credit card statement PDF</label>
        <p className="my-2 max-w-2xl text-sm" id="truth-disclosure">CreditIQ receives the PDF and sends it to Anthropic for analysis. This analysis does not save the PDF or add anything to your wallet. Use an unlocked PDF under 4 MB. <Link className="underline" href="/privacy">Privacy policy</Link></p>
        <input id="truth-pdf" type="file" accept="application/pdf,.pdf" aria-describedby="truth-disclosure" disabled={loading} className="my-2 block max-w-full text-sm" onChange={event => {
          const selected = event.target.files?.[0];
          setUpgrade(false);
          setReport(undefined);
          if (selected && (selected.type !== 'application/pdf' || !selected.size || selected.size > 4 * 1024 * 1024)) {
            event.target.value = '';
            setFile(undefined);
            setError('Choose a PDF under 4 MB.');
          } else {
            setFile(selected);
            setError('');
          }
        }} />
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className="approved-primary min-h-11" onClick={analyze} disabled={loading || !file}>{loading ? 'Analysing…' : 'Analyse my statement'}</button>
          <button type="button" className="approved-secondary min-h-11" disabled={loading} onClick={() => { setError(''); setUpgrade(false); setReport({ statement: sample, sample: true }); }}>View sample report</button>
        </div>
        {error && <p className="mt-3" role="alert">{error} {upgrade && <Link href="/pro" className="underline">See Pro plans</Link>}</p>}
      </div>
      {report && statement && <section aria-live="polite" className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
        <p className="text-sm">{report.sample ? 'Example only · synthetic data' : 'Extracted from your PDF. Confirm these figures against the original statement.'}</p>
        <h2 className="my-2 text-2xl font-semibold">{typeof statement.card_type === 'string' ? statement.card_type : 'Statement report'}</h2>
        {typeof statement.statement_date === 'string' && <p>{statement.statement_date}</p>}
        <dl className="my-4 grid grid-cols-2 gap-4">
          <div><dt>Purchases this cycle</dt><dd className="font-semibold">{display(statement.financials?.purchases_this_cycle, true)}</dd></div>
          <div><dt>Finance charges</dt><dd className="font-semibold">{display(statement.financials?.finance_charges, true)}</dd></div>
          <div><dt>Points earned this cycle</dt><dd className="font-semibold">{display(statement.points?.points_earned_this_cycle)}</dd></div>
          <div><dt>Closing points balance</dt><dd className="font-semibold">{display(statement.points?.closing_balance)}</dd></div>
        </dl>
        {!report.sample && <Link className="underline" href="/upload-statement">Open the wallet statement import</Link>}
      </section>}
    </div>
  );
}
