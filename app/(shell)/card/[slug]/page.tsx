import { notFound, permanentRedirect } from 'next/navigation';
import { CARD_ISSUER_COMPARISON } from '@/lib/data/card-issuer-comparison';
import { SEED_CARDS } from '@/lib/data/seed-cards';
import { formatINRFull } from '@/lib/utils';
import { DesignFooter } from '@/components/design/Footer';
import { CardDetailClient } from './CardDetailClient';

export async function generateStaticParams() {
  const slugs = new Set(SEED_CARDS.map((card) => card.slug));
  for (const terms of CARD_ISSUER_COMPARISON) {
    slugs.add(terms.slug);
    for (const alias of terms.catalogueAliases) slugs.add(alias);
  }
  return Array.from(slugs, (slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const card = SEED_CARDS.find((c) => c.slug === params.slug);
  if (!card) {
    const terms = CARD_ISSUER_COMPARISON.find((entry) => entry.slug === params.slug);
    if (!terms) return { title: 'Card not found | CreditIQ' };
    return {
      title: `${terms.name} | CreditIQ`,
      description: `Issuer-published fees, rewards and waiver conditions for ${terms.name}.`,
      alternates: { canonical: `https://creditiq.app/card/${terms.slug}` },
    };
  }
  const fee = card.annual_fee_inr === 0 ? 'zero annual fee' : `Rs.${card.annual_fee_inr} annual fee`;
  const desc = `${card.name} review -- ${card.best_for}. ${fee}, ${card.base_reward_rate}% base reward rate. Compare with other ${card.bank} credit cards on CreditIQ.`;
  return {
    title: `${card.name} Review 2026 | CreditIQ`,
    description: desc,
    keywords: [`${card.name}`, `${card.bank} credit card`, `${card.name} review`, `${card.name} benefits`, `best ${card.bank} credit card india`],
    openGraph: {
      title: `${card.name} - Honest Review | CreditIQ`,
      description: desc,
      url: `https://creditiq.app/card/${card.slug}`,
      images: [`https://creditiq.app/og?title=${encodeURIComponent(card.name)}&subtitle=${encodeURIComponent(card.best_for)}&badge=${encodeURIComponent(card.bank)}`],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${card.name} Review | CreditIQ`,
      description: desc,
    },
    alternates: { canonical: `https://creditiq.app/card/${card.slug}` },
  };
}

export default function CardDetailPage({ params }: { params: { slug: string } }) {
  const card = SEED_CARDS.find((c) => c.slug === params.slug);
  if (!card) {
    const alias = CARD_ISSUER_COMPARISON.find((entry) => entry.catalogueAliases.some((slug) => slug === params.slug));
    if (alias) permanentRedirect(`/card/${alias.slug}`);
    const terms = CARD_ISSUER_COMPARISON.find((entry) => entry.slug === params.slug);
    if (!terms) notFound();

    return (
      <main className="page-fade">
        <article className="mx-auto max-w-3xl space-y-6 px-5 py-12">
          <header>
            <h1 className="text-3xl font-bold">{terms.name}</h1>
            <p>Issuer terms checked on <time dateTime={terms.lastVerified}>{terms.lastVerified}</time>.</p>
          </header>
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
        </article>
        <DesignFooter />
      </main>
    );
  }

  const annualFee = card.annual_fee_inr ?? 0;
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
    annualPercentageRate: (card as any).apr_percent ?? 40,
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(financialProduct) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPage) }} />
      <CardDetailClient card={card} />
      <DesignFooter />
    </main>
  );
}
