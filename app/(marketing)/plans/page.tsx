import type { Metadata } from 'next';
import Link from 'next/link';
import { PLANS } from '@/lib/plans';
import { formatINRFull } from '@/lib/utils';

export const metadata: Metadata = { title: 'Plans | CreditIQ' };

const MONO = 'var(--font-jbmono), ui-monospace, monospace';
const clash = 'var(--font-clash), system-ui, sans-serif';

export default function PlansPage() {
  return (
    <main style={{ background: 'var(--bg-deep, #0E1420)', color: '#C7CDD6', minHeight: '100vh', fontFamily: 'var(--font-satoshi), system-ui, sans-serif' }}>
      <div style={{ maxWidth: 720, margin: '0 auto', padding: 'clamp(56px,10vw,120px) clamp(20px,5vw,48px)' }}>
        <Link href="/" style={{ fontSize: 13, color: '#8A93A3', textDecoration: 'none' }}>← Back</Link>
        <h1 style={{ fontFamily: clash, fontSize: 'clamp(32px,6vw,52px)', fontWeight: 600, letterSpacing: '-0.02em', margin: '16px 0 8px', color: '#F5F0E8' }}>
          Pay once. Renew when you want.
        </h1>
        <p style={{ color: '#9AA3B2', fontSize: 16, lineHeight: 1.6, margin: '0 0 36px' }}>
          One-time — not a subscription. Free gives you estimates; paid verifies them from your real statements.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          {Object.values(PLANS).map((p) => (
            <div key={p.label} style={{ flex: '1 1 220px', maxWidth: 300, background: p.months === 12 ? 'rgba(201,151,46,0.08)' : 'rgba(245,240,232,0.04)', border: `1px solid ${p.months === 12 ? 'var(--prov-cached)' : 'rgba(245,240,232,0.14)'}`, borderRadius: 18, padding: 28 }}>
              {p.months === 12 && <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--prov-cached)', marginBottom: 12 }}>Best value</div>}
              <div style={{ fontSize: 14, color: '#9AA3B2', marginBottom: 4 }}>{p.label}</div>
              <div style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontSize: 48, fontWeight: 700, color: '#F5F0E8' }}>{formatINRFull(p.amount / 100)}</div>
              <div style={{ fontSize: 12, color: '#8A93A3' }}>one-time</div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-4">
          <Link className="btn-primary inline-flex min-h-11 items-center" href="/login?next=%2Fpro">Continue to Pro</Link>
          <Link className="inline-flex min-h-11 items-center underline" href="/cards">Browse cards for free</Link>
        </div>
      </div>
    </main>
  );
}
