import { Metadata } from 'next';
import Link from 'next/link';
import { SlidersHorizontal, Sparkles } from 'lucide-react';
import { CardsClient } from './CardsClient';
import { getPublicCatalogue } from '@/lib/public-catalogue';

export const revalidate = 300; // revalidate every 5 mins

export const metadata: Metadata = {
  title: 'Every credit card we track in India, ranked by what it earns | CreditIQ',
  description: 'Ranked by what each card actually earns at your spend — real reward rates, fees and live devaluations, with zero affiliate bias. HDFC, Axis, SBI, ICICI, Amex, IDFC First and more.',
  keywords: 'credit cards India 2026, best credit card India, HDFC credit card, Axis credit card, SBI credit card, compare credit cards India',
  alternates: { canonical: 'https://creditiq.app/cards' },
  openGraph: {
    title: 'Every card we track, ranked by what it earns you | CreditIQ',
    description: 'Ranked by what each card actually earns — with zero affiliate bias.',
    url: 'https://creditiq.app/cards',
  },
};

export default async function CardsIndexPage({ searchParams }: { searchParams: { q?: string; bank?: string; category?: string } }) {
  const cards = (await getPublicCatalogue()).map(({
    id, slug, name, bank, tier, highlights, annual_fee_inr, forex_markup_percent, best_for, color, category, network,
  }) => ({ id, slug, name, bank, tier, highlights, annual_fee_inr, forex_markup_percent, best_for, color, category, network }));
  const totalCards = cards.length;
  const banks = [...new Set(cards.map((c: any) => c.bank))].sort();

  return (
    <main className="ciq-approved-cards">
      <header className="approved-page-header">
        <div><span className="approved-eyebrow">Find your next card</span><h1>Card Explorer</h1><p>Compare real rewards, fees and benefits for how you actually spend.</p></div>
        <Link className="approved-secondary" href="/profile"><SlidersHorizontal size={15} /> My preferences</Link>
      </header>
      <section className="approved-card-finder">
        <div><span className="approved-section-kicker">AI card finder</span><h2>What matters most to you?</h2></div>
        <div className="approved-finder-chips"><Link href="/cards?category=travel#catalogue">Travel rewards</Link><Link href="/cards?category=cashback#catalogue">Cashback</Link><Link href="/cards?category=lounge#catalogue">Lounge access</Link><Link href="/cards?category=no-annual-fee#catalogue">No annual fee</Link><Link href="/cards?category=business#catalogue">Business spend</Link></div>
        <Link className="approved-primary" href="/smart-match"><Sparkles size={15} /> Find my matches</Link>
      </section>
      <div className="approved-card-count"><b>{totalCards} cards tracked</b><span>{banks.length} banks · original artwork · transparent fees</span></div>
      <CardsClient initialCards={cards} query={searchParams} />
    </main>
  );
}
