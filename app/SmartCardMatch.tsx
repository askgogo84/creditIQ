'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSpend, SPEND_MIN, SPEND_MAX, SPEND_STEP } from '@/components/marketing/landing/SpendContext';
import { SEED_CARDS } from '@/lib/data/seed-cards';
import { CASHBACK_CATEGORIES, estimateCashback } from '@/lib/cashback-estimate';
import { compareHref } from '@/lib/catalogue-routes';
import { formatINRFull } from '@/lib/utils';
import styles from './page.module.css';

export function SmartCardMatch() {
  const { spend, setSpend } = useSpend();
  const [maxFee, setMaxFee] = useState(1500);
  const [bucket, setBucket] = useState('');
  const category = CASHBACK_CATEGORIES.find(entry => entry.bucket === bucket);
  const profile = { monthly_total_inr: spend, ...(category?.field ? { [category.field]: spend } : {}) };
  const results = SEED_CARDS.flatMap(card => {
    if (card.annual_fee_inr > maxFee) return [];
    const estimate = estimateCashback(card, profile, category ? 'provided' : 'default');
    return estimate ? [{ card, estimate }] : [];
  }).sort((a, b) => b.estimate.recurring_value_inr - a.estimate.recurring_value_inr).slice(0, 3);

  return (
    <div className={styles['hm-cashback']}>
      <div className={styles['hm-cashback-controls']}>
        <label>
          Monthly spend <strong>{formatINRFull(spend)}</strong>
          <input type="range" min={SPEND_MIN} max={SPEND_MAX} step={SPEND_STEP} value={spend} onChange={event => setSpend(Number(event.target.value))} />
        </label>
        <label>
          Spend category
          <select value={bucket} onChange={event => setBucket(event.target.value)}>
            <option value="">Sample spending mix</option>
            {CASHBACK_CATEGORIES.map(entry => <option key={entry.bucket} value={entry.bucket}>{entry.bucket}</option>)}
          </select>
        </label>
        <label>
          Maximum annual fee
          <select value={maxFee} onChange={event => setMaxFee(Number(event.target.value))}>
            {[0, 500, 1500, 5000, 15000].map(fee => <option key={fee} value={fee}>{formatINRFull(fee)}</option>)}
          </select>
        </label>
      </div>
      <div className={styles['hm-cashback-grid']} aria-live="polite">
        {results.map(({ card, estimate }) => (
          <article key={card.slug}>
            <h3><Link href={'/card/' + card.slug}>{card.name}</Link></h3>
            <strong>{formatINRFull(estimate.recurring_value_inr)}</strong>
            <small>Estimated annual cashback after listed fee</small>
            <details>
              <summary>See the calculation</summary>
              <dl>
                <div><dt>Annual cashback</dt><dd>{formatINRFull(estimate.gross_rewards_inr)}</dd></div>
                <div><dt>Listed renewal fee</dt><dd>{formatINRFull(card.annual_fee_inr)}</dd></div>
                <div><dt>Catalogue checked</dt><dd><time>{card.last_verified}</time></dd></div>
              </dl>
              <Link href={'/card/' + card.slug}>Card details</Link>
            </details>
          </article>
        ))}
        {results.length === 0 && <p>No supported cashback cards match this fee limit.</p>}
      </div>
      <p className={styles['hm-cashback-note']}>Estimates use eligible spending repeated over 12 months. Taxes, joining fees, fee waivers and merchant-specific offers are excluded. Issuer caps and exclusions can affect actual rewards.</p>
      <div className="flex flex-wrap gap-3">
        {results.length > 1 && <Link className={styles['hm-btn']} href={compareHref(results.map(({ card }) => card.slug))}>Compare these cards</Link>}
        <Link className={styles['hm-btn']} href="/cards?category=travel">Browse travel cards</Link>
        <Link className={styles['hm-btn']} href="/cards?category=lounge">Browse lounge cards</Link>
        <Link className={styles['hm-btn']} href="/statement-truth">Analyse a statement</Link>
        <Link className={styles['hm-btn']} href="/rewards">Track rewards and deadlines</Link>
      </div>
    </div>
  );
}
