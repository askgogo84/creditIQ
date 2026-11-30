import { notFound, permanentRedirect } from 'next/navigation';
import { CARD_ISSUER_COMPARISON } from '@/lib/data/card-issuer-comparison';
import Link from 'next/link';
import { canonicalCardSlug, compareHref } from '@/lib/catalogue-routes';
import { getPublicCatalogue, findPublicCard } from '@/lib/public-catalogue';
import { isFieldUnknown } from '@/lib/data/unverified-cards';
import { findHistoricalCardIdentity, SEED_CARDS } from '@/lib/data/seed-cards';
import { formatINRFull } from '@/lib/utils';
import { DesignFooter } from '@/components/design/Footer';
import { CardDetailClient } from './CardDetailClient';

export async function generateStaticParams() {
  const slugs = new Set(SEED_CARDS.map((card) => card.slug));
  for (const terms of CARD_ISSUER_COMPARISON) slugs.add(terms.slug);
  return Array.from(slugs, (slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const card = findPublicCard(await getPublicCatalogue(), params.slug);
  if (!card) {
    const historical = findHistoricalCardIdentity(params.slug);
    return {
      title: historical ? historical.name + ' | CreditIQ' : 'Card not found | CreditIQ',
      robots: { index: false, follow: true },
    };
  }
  const desc = 'Explore ' + card.name + ' fees and rewards in the CreditIQ catalogue.';
  return {
    title: `${card.name} Review 2026 | CreditIQ`,
    description: desc,
    keywords: [`${card.name}`, `${card.bank} credit card`, `${card.name} review`, `${card.name} benefits`, `best ${card.bank} credit card india`],
    openGraph: {
      title: `${card.name} - Honest Review | CreditIQ`,
      description: desc,
      url: `https://creditiq.app/card/${card.slug}`,
      images: [`https://creditiq.app/og?title=${encodeURIComponent(card.name)}&subtitle=${encodeURIComponent(card.best_for || '')}&badge=${encodeURIComponent(card.bank)}`],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${card.name} Review | CreditIQ`,
      description: desc,
    },
    alternates: { canonical: `https://creditiq.app/card/${card.slug}` },
  };
}

export const revalidate = 300;

export default async function CardDetailPage({ params }: { params: { slug: string } }) {
  const product = findPublicCard(await getPublicCatalogue(), canonicalCardSlug(params.slug));
  if (!product) {
    const historical = findHistoricalCardIdentity(params.slug);
    if (!historical) notFound();
    return (
      <main className="page-fade">
        <article className="mx-auto max-w-3xl space-y-4 px-5 py-12">
          <p>{historical.bank}</p>
          <h1 className="text-3xl font-bold">{historical.name}</h1>
          <p>Current terms for this card are unavailable in CreditIQ. Check with the issuer for current fees and benefits.</p>
          <Link className="btn-primary inline-flex" href={'/cards?bank=' + encodeURIComponent(historical.bank)}>Browse the current catalogue</Link>
        </article>
        <DesignFooter />
      </main>
    );
  }
  if (product.slug !== params.slug) permanentRedirect('/card/' + product.slug);

  const seed = SEED_CARDS.find(entry => entry.slug === product.slug && entry.active !== false);
  const card = seed && { ...seed, name: product.name, annual_fee_inr: product.annual_fee_inr ?? seed.annual_fee_inr,
    joining_fee_inr: product.joining_fee_inr ?? seed.joining_fee_inr, fee_waiver_spend_inr: product.fee_waiver_spend_inr ?? seed.fee_waiver_spend_inr };
  const terms = CARD_ISSUER_COMPARISON.find(entry => entry.slug === product.slug);
  const issuerEvidence = terms ? (
    <section className="mx-auto max-w-3xl space-y-6 px-5 py-10" aria-label="Issuer evidence">
      <h2 className="text-2xl font-semibold">Issuer terms</h2>
      <p>Issuer terms checked on <time dateTime={terms.lastVerified}>{terms.lastVerified}</time>.</p>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div><dt>Joining fee</dt><dd>{formatINRFull(terms.joiningFeeInr)} plus taxes</dd></div>
            <div><dt>Renewal fee</dt><dd>{formatINRFull(terms.annualFeeInr)} plus taxes</dd></div>
            <div><dt>Eligible spend for renewal waiver</dt><dd>{formatINRFull(terms.annualFeeWaiverSpendInr)}</dd></div>
            <div><dt>Forex markup</dt><dd>{terms.forexMarkupPercent}%</dd></div>
            <div><dt>Base rewards</dt><dd>{terms.baseEarn.points} {terms.rewardCurrency} per {formatINRFull(terms.baseEarn.perEligibleSpendInr)}</dd></div>
          </dl>
          <ul className="list-disc space-y-2 pl-5">
            {terms.conditions.map((condition) => <li key={condition}>{condition}</li>)}
          </ul>
          <section>
            <h2 className="text-xl font-semibold">Issuer sources</h2>
            <ul className="space-y-2 break-words">
              {[...new Set([terms.issuerProductUrl, ...terms.issuerSourceUrls])].map((url) => (
                <li key={url}><a className="underline" href={url}>{url}</a></li>
              ))}
            </ul>
          </section>
    </section>
  ) : null;

  if (terms && !card) {
    return (
      <main className="page-fade">
        <header className="mx-auto max-w-3xl space-y-4 px-5 pt-10">
          <Link href="/cards" className="underline">Card Explorer</Link>
          <h1 className="text-3xl font-bold">{terms.name}</h1>
          <Link className="btn-primary inline-flex" href={compareHref([product.slug])}>Compare this card</Link>
        </header>
        {issuerEvidence}
        <DesignFooter />
      </main>
    );
  }

  if (!card) {
    const fee = (field: 'joining_fee_inr' | 'annual_fee_inr') => {
      const amount = product[field];
      return Number.isFinite(amount) && !isFieldUnknown(product.slug, field) ? formatINRFull(amount) : 'Unknown';
    };
    return (
      <main className="page-fade">
        <article className="mx-auto max-w-3xl space-y-6 px-5 py-12">
          <Link href="/cards" className="underline">Card Explorer</Link>
          <header>
            <p>{product.bank}</p>
            <h1 className="text-3xl font-bold">{product.name}</h1>
            <p>Catalogue data. Check current terms with the issuer.</p>
          </header>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div><dt>Annual fee</dt><dd>{fee('annual_fee_inr')}</dd></div>
            <div><dt>Joining fee</dt><dd>{fee('joining_fee_inr')}</dd></div>
          </dl>
          <p>{product.last_verified ? 'Catalogue check: ' + product.last_verified.slice(0, 10) : 'Catalogue check date unavailable.'}</p>
          <Link className="btn-primary inline-flex" href={compareHref([product.slug])}>Compare this card</Link>
        </article>
        <DesignFooter />
      </main>
    );
  }

  const annualFee = card.annual_fee_inr;
  const category = Array.isArray((card as any).category)
    ? ((card as any).category[0] ?? 'Rewards')
    : ((card as any).category ?? 'Rewards');

  // FinancialProduct + FAQPage JSON-LD (ported from the retired /cards/[slug] route,
  // repointed to the canonical /card/<slug> URL).
  const financialProduct = {
    '@context': 'https://schema.org',
    '@type': 'FinancialProduct',
    name: card.name,
    description: `${card.name} credit card by ${card.bank}`,
    provider: { '@type': 'BankOrCreditUnion', name: card.bank },
    annualPercentageRate: card.apr_percent,
    feesAndCommissionsSpecification: `Annual fee: Rs.${annualFee}`,
    url: `https://creditiq.app/card/${card.slug}`,
  };

  const faqPage = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `What is the annual fee of ${card.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: annualFee === 0
            ? `${card.name} has no annual fee -- it is a lifetime free credit card.`
            : `The annual fee for ${card.name} is Rs.${annualFee} + GST.`,
        },
      },
      {
        '@type': 'Question',
        name: `Is ${card.name} good for travel?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${card.name} is a ${category} card from ${card.bank}. ${String(category).toLowerCase().includes('travel')
            ? 'Yes, it offers travel benefits including lounge access and air miles.'
            : 'It is not primarily a travel card, but may offer some travel benefits.'}`,
        },
      },
      {
        '@type': 'Question',
        name: `How to apply for ${card.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `You can apply for ${card.name} online through ${card.bank}'s website or through CreditIQ's unbiased apply link. Eligibility typically requires a credit score of 750+ and a minimum income as per bank criteria.`,
        },
      },
    ],
  };

  return (
    <main className="page-fade">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(financialProduct).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPage).replace(/</g, '\\u003c') }} />
      <CardDetailClient card={card} />
      {issuerEvidence}
      <DesignFooter />
    </main>
  );
}
