// lib/data/card-issuer-travel-terms.ts
//
// Issuer-verified fees, forex markup and international lounge entitlements for the
// premium and travel cards the public CreditIQ connector serves. Read ONLY by the
// connector (lib/mcp/tools.ts); the website's card pages keep using
// card-issuer-comparison.ts, whose consumers require fields (baseEarn, an HDFC/Axis
// bank mapping) that this file deliberately does not carry.
//
// ── PROVENANCE ─────────────────────────────────────────────────────────────
// Checked 2026-12-16 against each issuer's own India site (.bank.in domains, sbicard.com,
// bobcard.co.in) and the issuer's published MITC / schedule of charges / key fact
// statement. No aggregator (Paisabazaar, BankBazaar, CardInsider, Technofino, CardExpert)
// is the source of any value here. Pages were read through a text-extracting fetch, some
// from cached copies dated mid-Oct to mid-Dec 2026 — the issuer document dates are in
// each card's conditions. Re-read a source before relying on its number for a release.
//
// ── NULLS ──────────────────────────────────────────────────────────────────
// null + field listed in unverifiedFields  → checked, could NOT be confirmed (unknown or
//                                            the issuer's own sources disagree). Shown as
//                                            unknown, never filled from the catalogue.
// null + field NOT listed                  → the issuer states there is none (e.g. no
//                                            spend-based renewal waiver). Explained in
//                                            conditions.
//
// Six cards were verified but are NOT in the CreditIQ catalogue, so the connector cannot
// serve them: sbi-aurum, kotak-white-reserve, indusind-avios, hsbc-travelone,
// bob-etihad-guest-premium, rbl-world-safari. Their verified terms are kept in
// docs/connector/ISSUER-TERMS-2026-12-16.md for when the catalogue adds them.
//
// Cards researched and deliberately LEFT OUT: yes-marquee (no reachable issuer page or
// MITC — every field unknown) and hsbc-premier (only an MITC printed 11/2023 was
// reachable; its lounge terms expired 31 Dec 2024). Both stay on catalogue data, which
// the connector already labels stale.

export type VerifiedLounge = {
  scope: 'domestic' | 'international'
  network: string
  visitsPerYear: number | null
  visitsPerQuarter: number | null
  unlimited: boolean
  sourceUrl: string
}

export type VerifiedTravelTerms = {
  slug: string
  catalogueAliases: readonly string[]
  names: readonly string[]
  name: string
  issuer: string
  lastVerified: string
  currentStatus: 'current' | 'discontinued' | 'unconfirmed'
  annualFeeInr: number | null
  joiningFeeInr: number | null
  annualFeeWaiverSpendInr: number | null
  forexMarkupPercent: number | null
  /** Catalogue field names this snapshot checked but could not confirm. */
  unverifiedFields: readonly ('annual_fee_inr' | 'joining_fee_inr' | 'fee_waiver_spend_inr' | 'forex_markup_percent')[]
  /** International lounge entitlement as the issuer states it. Absent = not confirmed; the catalogue row is used. */
  lounges?: readonly VerifiedLounge[]
  issuerProductUrl: string
  issuerSourceUrls: readonly string[]
  conditions: readonly string[]
}

const CHECKED = '2026-12-16'

export const CARD_ISSUER_TRAVEL_TERMS: readonly VerifiedTravelTerms[] = [
  // ── HDFC Bank ────────────────────────────────────────────────────────────
  // HDFC Infinia lives in card-issuer-comparison.ts (verified 29 Nov 2026) and is not repeated here.
  {
    slug: 'hdfc-regalia-gold', catalogueAliases: [], names: ['hdfc regalia gold', 'regalia gold'],
    name: 'HDFC Bank Regalia Gold Credit Card', issuer: 'HDFC Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 2500, joiningFeeInr: 2500, annualFeeWaiverSpendInr: 400000, forexMarkupPercent: 2,
    unverifiedFields: [],
    lounges: [{ scope: 'international', network: 'Priority Pass', visitsPerYear: 6, visitsPerQuarter: null, unlimited: false,
      sourceUrl: 'https://www.hdfc.bank.in/credit-cards/regalia-gold-credit-card' }],
    issuerProductUrl: 'https://www.hdfc.bank.in/credit-cards/regalia-gold-credit-card',
    issuerSourceUrls: [
      'https://www.hdfc.bank.in/credit-cards/regalia-gold-credit-card/fees-and-charges',
      'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/pdf/common/Credit-Cards/Regalia-Gold-Product-feature-change.pdf',
    ],
    conditions: [
      'Taxes are extra. Renewal fee waived on ₹4 lakh of retail spend within 12 billing cycles of the anniversary year.',
      'Six international lounge visits per calendar year outside India, shared between primary and add-on cards (unchanged by the 15 May 2026 product changes).',
      'Separate from the 2% forex markup, a 1.75% dynamic currency conversion markup applies to INR transactions abroad or with foreign-registered merchants from 15 May 2026.',
    ],
  },
  {
    slug: 'hdfc-diners-black', catalogueAliases: [], names: ['hdfc diners club black', 'diners club black', 'diners black metal'],
    name: 'HDFC Bank Diners Club Black Metal Edition Credit Card', issuer: 'HDFC Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 10000, joiningFeeInr: 10000, annualFeeWaiverSpendInr: 800000, forexMarkupPercent: 2,
    unverifiedFields: [],
    lounges: [{ scope: 'international', network: 'Network not named by issuer', visitsPerYear: null, visitsPerQuarter: null, unlimited: true,
      sourceUrl: 'https://hdfc.bank.in/credit-cards/diners-club-black-metal-edition-credit-card' }],
    issuerProductUrl: 'https://hdfc.bank.in/credit-cards/diners-club-black-metal-edition-credit-card',
    issuerSourceUrls: [
      'https://www.hdfc.bank.in/credit-cards/diners-club-black-metal-edition-credit-card/fees-and-charges',
      'https://hdfc.bank.in/credit-cards/diners-club-black-metal-edition-credit-card',
      'https://www.hdfc.bank.in/credit-cards/diners-club-black-credit-card',
    ],
    conditions: [
      'These are the Metal Edition terms. The original Diners Club Black is closed to new applicants; it carries the same fee and 2% markup but a ₹5 lakh renewal waiver instead of ₹8 lakh.',
      'Taxes are extra. Unlimited lounge access in India and abroad for primary and add-on members.',
      'Airline transfer partners are listed only behind the HDFC SmartBuy login and are not shown here.',
    ],
  },
  {
    slug: 'hdfc-diners-privilege', catalogueAliases: [], names: ['hdfc diners privilege', 'diners club privilege'],
    name: 'HDFC Bank Diners Club Privilege Credit Card', issuer: 'HDFC Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 1000, joiningFeeInr: 1000, annualFeeWaiverSpendInr: 300000, forexMarkupPercent: 3.5,
    unverifiedFields: [],
    lounges: [{ scope: 'international', network: 'Network not named by issuer', visitsPerYear: null, visitsPerQuarter: 1, unlimited: false,
      sourceUrl: 'https://www.hdfc.bank.in/credit-cards/diners-privilege-credit-card' }],
    issuerProductUrl: 'https://www.hdfc.bank.in/credit-cards/diners-privilege-credit-card',
    issuerSourceUrls: [
      'https://www.hdfc.bank.in/credit-cards/diners-privilege-credit-card',
      'https://www.hdfc.bank.in/credit-cards/diners-privilege-credit-card/fees-and-charges',
    ],
    conditions: [
      'Taxes are extra. The quarterly international lounge visit requires ₹60,000 of spend in the previous quarter and is issued as a voucher from 1 July 2026.',
    ],
  },
  {
    slug: 'hdfc-marriott-bonvoy', catalogueAliases: [], names: ['marriott bonvoy hdfc', 'hdfc marriott bonvoy'],
    name: 'Marriott Bonvoy HDFC Bank Credit Card', issuer: 'HDFC Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 3000, joiningFeeInr: 3000, annualFeeWaiverSpendInr: null, forexMarkupPercent: null,
    unverifiedFields: ['forex_markup_percent'],
    lounges: [{ scope: 'international', network: 'Network not named by issuer', visitsPerYear: 12, visitsPerQuarter: null, unlimited: false,
      sourceUrl: 'https://v.hdfc.bank.in/marriott/index.html' }],
    issuerProductUrl: 'https://www.hdfc.bank.in/marriott-bonvoy',
    issuerSourceUrls: [
      'https://www.hdfc.bank.in/credit-cards/marriott-bonvoy-credit-card/fees-and-charges',
      'https://www.hdfc.bank.in/marriott-bonvoy',
      'https://v.hdfc.bank.in/marriott/index.html',
    ],
    conditions: [
      'Taxes are extra. HDFC states this card is not eligible for a renewal fee waiver.',
      'Forex markup is withheld: HDFC\'s current pages do not state it, and the only figure found is on an older undated page.',
    ],
  },
  {
    slug: 'tata-neu-infinity-hdfc', catalogueAliases: [], names: ['tata neu infinity hdfc', 'tata neu infinity'],
    name: 'Tata Neu Infinity HDFC Bank Credit Card', issuer: 'HDFC Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 1499, joiningFeeInr: 1499, annualFeeWaiverSpendInr: 300000, forexMarkupPercent: null,
    unverifiedFields: ['forex_markup_percent'],
    lounges: [{ scope: 'international', network: 'Priority Pass', visitsPerYear: 4, visitsPerQuarter: 1, unlimited: false,
      sourceUrl: 'https://www.hdfc.bank.in/credit-cards/tata-neu-infinity-hdfc-bank-credit-card' }],
    issuerProductUrl: 'https://www.hdfc.bank.in/credit-cards/tata-neu-infinity-hdfc-bank-credit-card',
    issuerSourceUrls: [
      'https://www.hdfc.bank.in/credit-cards/tata-neu-infinity-hdfc-bank-credit-card/fees-and-charges',
      'https://www.hdfc.bank.in/credit-cards/tata-neu-infinity-hdfc-bank-credit-card',
    ],
    conditions: [
      'Taxes are extra. Renewal fee waived on ₹3 lakh of spend in the year before renewal.',
      'Priority Pass applies to the Visa variant only and is issued on request; 4 visits a year shared between primary and add-on cards.',
      'Forex markup is withheld: HDFC\'s current pages do not state it, and the only figure found is on an older undated page.',
    ],
  },
  // ── Axis Bank ────────────────────────────────────────────────────────────
  {
    slug: 'axis-magnus-burgundy', catalogueAliases: [], names: ['axis magnus for burgundy', 'magnus for burgundy', 'magnus burgundy'],
    name: 'Axis Bank Magnus for Burgundy Credit Card', issuer: 'Axis Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 30000, joiningFeeInr: 30000, annualFeeWaiverSpendInr: 3000000, forexMarkupPercent: 2,
    unverifiedFields: [],
    issuerProductUrl: 'https://www.axis.bank.in/cards/credit-card/axis-bank-magnus-credit-card',
    issuerSourceUrls: [
      'https://www.axis.bank.in/cards/credit-card/axis-bank-magnus-credit-card/more-benefits',
      'https://www.axis.bank.in/docs/default-source/default-document-library/mitc-credit-cards.pdf',
      'https://www.axis.bank.in/docs/default-source/default-document-library/credit-card/sosc-credit-cards.pdf',
    ],
    conditions: [
      'Taxes are extra. Renewal fee waived on eligible spend of ₹30 lakh in the preceding card anniversary year (Axis schedule of charges, updated 8 Oct 2026).',
      'International lounge terms are not stated here: the only Burgundy-specific lounge text predates the 20 June 2025 terms update. Confirm with Axis Bank.',
      'Reverts to standard Magnus terms if the Burgundy relationship lapses.',
    ],
  },
  {
    slug: 'axis-atlas', catalogueAliases: [], names: ['axis atlas', 'axis bank atlas'],
    name: 'Axis Bank Atlas Credit Card', issuer: 'Axis Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 5000, joiningFeeInr: 5000, annualFeeWaiverSpendInr: null, forexMarkupPercent: 3.5,
    unverifiedFields: [],
    lounges: [{ scope: 'international', network: 'Network not named by issuer', visitsPerYear: 4, visitsPerQuarter: null, unlimited: false,
      sourceUrl: 'https://www.axis.bank.in/cards/credit-card/axis-bank-atlas-credit-card' }],
    issuerProductUrl: 'https://www.axis.bank.in/cards/credit-card/axis-bank-atlas-credit-card',
    issuerSourceUrls: [
      'https://www.axis.bank.in/cards/credit-card/axis-bank-atlas-credit-card',
      'https://www.axis.bank.in/docs/default-source/default-document-library/mitc-credit-cards.pdf',
    ],
    conditions: [
      'Taxes are extra. Axis lists no spend-based renewal fee waiver for Atlas.',
      'International lounge visits depend on the annual spend tier: 4 at the base (Silver) tier, 6 at Gold, 12 at Platinum.',
    ],
  },
  {
    slug: 'axis-reserve', catalogueAliases: [], names: ['axis reserve', 'axis bank reserve'],
    name: 'Axis Bank Reserve Credit Card', issuer: 'Axis Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 50000, joiningFeeInr: 50000, annualFeeWaiverSpendInr: 3500000, forexMarkupPercent: 1.5,
    unverifiedFields: [],
    lounges: [{ scope: 'international', network: 'Priority Pass', visitsPerYear: null, visitsPerQuarter: null, unlimited: true,
      sourceUrl: 'https://www.axis.bank.in/cards/credit-card/reserve-credit-card/beyond-expectations-always' }],
    issuerProductUrl: 'https://www.axis.bank.in/cards/credit-card/reserve-credit-card/beyond-expectations-always',
    issuerSourceUrls: [
      'https://www.axis.bank.in/cards/credit-card/reserve-credit-card/beyond-expectations-always',
      'https://www.axis.bank.in/docs/default-source/default-document-library/mitc-credit-cards.pdf',
    ],
    conditions: [
      'Taxes are extra. The ₹35 lakh renewal waiver applies to customers onboarded from 1 Sep 2023; earlier customers have a ₹25 lakh threshold. Rent and wallet spends are excluded.',
    ],
  },
  {
    slug: 'axis-vistara-infinite', catalogueAliases: [], names: ['axis vistara infinite', 'axis bank vistara infinite'],
    name: 'Axis Bank Vistara Infinite Credit Card', issuer: 'Axis Bank', lastVerified: CHECKED, currentStatus: 'discontinued',
    annualFeeInr: 10000, joiningFeeInr: 10000, annualFeeWaiverSpendInr: null, forexMarkupPercent: 3.5,
    unverifiedFields: [],
    issuerProductUrl: 'https://www.axis.bank.in/cards/credit-card/axis-bank-vistara-infinite-credit-card',
    issuerSourceUrls: [
      'https://www.axis.bank.in/cards/credit-card/axis-bank-vistara-infinite-credit-card',
      'https://www.axis.bank.in/docs/default-source/default-document-library/credit-card/sosc-credit-cards.pdf',
    ],
    conditions: [
      'DISCONTINUED: Axis states the Vistara credit card is discontinued for spends after 15 December 2026, following the Vistara merger with Air India. Not available to new applicants.',
    ],
  },
  // ── ICICI Bank ───────────────────────────────────────────────────────────
  {
    slug: 'icici-emeralde', catalogueAliases: ['icici-emeralde-private-metal'], names: ['icici emeralde private metal', 'emeralde private metal'],
    name: 'ICICI Bank Emeralde Private Metal Credit Card', issuer: 'ICICI Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 12499, joiningFeeInr: 12499, annualFeeWaiverSpendInr: 1000000, forexMarkupPercent: 2,
    unverifiedFields: [],
    lounges: [{ scope: 'international', network: 'Priority Pass', visitsPerYear: null, visitsPerQuarter: null, unlimited: true,
      sourceUrl: 'https://www.icici.bank.in/personal-banking/cards/credit-card/emeralde-private-metal-credit-card' }],
    issuerProductUrl: 'https://www.icici.bank.in/personal-banking/cards/credit-card/emeralde-private-metal-credit-card',
    issuerSourceUrls: [
      'https://www.icici.bank.in/personal-banking/cards/credit-card/emeralde-private-metal-credit-card',
      'https://www.icici.bank.in/terms-condition/tnc-for-mitc',
    ],
    conditions: [
      'By invitation only, through an ICICI relationship manager. Taxes are extra; the forex markup also attracts GST.',
      'Renewal fee waived on spend over ₹10 lakh (ICICI MITC, updated 6 Nov 2026).',
    ],
  },
  {
    slug: 'icici-sapphiro', catalogueAliases: [], names: ['icici sapphiro', 'sapphiro'],
    name: 'ICICI Bank Sapphiro Credit Card', issuer: 'ICICI Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 3500, joiningFeeInr: 6500, annualFeeWaiverSpendInr: 600000, forexMarkupPercent: 3.5,
    unverifiedFields: [],
    lounges: [{ scope: 'international', network: 'Priority Pass', visitsPerYear: 2, visitsPerQuarter: null, unlimited: false,
      sourceUrl: 'https://www.icici.bank.in/personal-banking/cards/credit-card/sapphiro-card' }],
    issuerProductUrl: 'https://www.icici.bank.in/personal-banking/cards/credit-card/sapphiro-card',
    issuerSourceUrls: [
      'https://www.icici.bank.in/personal-banking/cards/credit-card/sapphiro-card',
      'https://www.icici.bank.in/terms-condition/tnc-for-mitc',
    ],
    conditions: [
      'Taxes are extra. Renewal fee waived on spend over ₹6 lakh. International lounge visits are for the primary cardholder (ICICI MITC, updated 6 Nov 2026).',
    ],
  },
  // ── SBI Card ─────────────────────────────────────────────────────────────
  {
    slug: 'sbi-elite', catalogueAliases: [], names: ['sbi elite', 'sbi card elite'],
    name: 'SBI Card ELITE', issuer: 'SBI Card', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 4999, joiningFeeInr: 4999, annualFeeWaiverSpendInr: 1000000, forexMarkupPercent: 1.99,
    unverifiedFields: [],
    lounges: [{ scope: 'international', network: 'Priority Pass', visitsPerYear: 6, visitsPerQuarter: 2, unlimited: false,
      sourceUrl: 'https://www.sbicard.com/en/faq/complimentary-priority-pass-membership.page' }],
    issuerProductUrl: 'https://www.sbicard.com/en/personal/credit-cards/lifestyle/sbi-card-elite.page',
    issuerSourceUrls: [
      'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/most-important-terms-and-conditions/mitc-english.pdf',
      'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/key-fact-statement.pdf',
      'https://www.sbicard.com/en/faq/complimentary-priority-pass-membership.page',
    ],
    conditions: [
      'Taxes are extra. SBI lists a first-year annual fee and a renewal fee rather than a separate joining fee. Renewal waived on annual spend of ₹10 lakh (SBI MITC, correct as on 4 Dec 2026).',
      'Complimentary Priority Pass visits apply to lounges outside India only.',
    ],
  },
  // ── Kotak Mahindra Bank ──────────────────────────────────────────────────
  // ── Other issuers ────────────────────────────────────────────────────────
  {
    slug: 'idfc-first-wealth', catalogueAliases: [], names: ['idfc first wealth', 'first wealth'],
    name: 'IDFC FIRST Wealth Credit Card', issuer: 'IDFC FIRST Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 0, joiningFeeInr: 0, annualFeeWaiverSpendInr: null, forexMarkupPercent: null,
    unverifiedFields: ['forex_markup_percent'],
    lounges: [{ scope: 'international', network: 'DreamFolks', visitsPerYear: null, visitsPerQuarter: 1, unlimited: false,
      sourceUrl: 'https://www.idfcfirst.bank.in/credit-card/wealth' }],
    issuerProductUrl: 'https://www.idfcfirst.bank.in/credit-card/wealth',
    issuerSourceUrls: ['https://www.idfcfirst.bank.in/credit-card/wealth', 'https://www.idfcfirst.bank.in/credit-card/benefits/forex-mark-up'],
    conditions: [
      'Lifetime free, so no renewal waiver applies.',
      'Forex markup is withheld: IDFC FIRST\'s own pages state both 0% and 1.5% (+GST). Confirm with the issuer.',
      'Each month\'s lounge visit requires ₹20,000 of spend in the previous calendar month.',
    ],
  },
  {
    slug: 'sc-ultimate', catalogueAliases: [], names: ['standard chartered ultimate', 'sc ultimate'],
    name: 'Standard Chartered Ultimate Credit Card', issuer: 'Standard Chartered', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 5000, joiningFeeInr: 5000, annualFeeWaiverSpendInr: null, forexMarkupPercent: 2,
    unverifiedFields: ['fee_waiver_spend_inr'],
    lounges: [{ scope: 'international', network: 'Priority Pass', visitsPerYear: 12, visitsPerQuarter: null, unlimited: false,
      sourceUrl: 'https://www.sc.bank.in/credit-cards/ultimate-card/' }],
    issuerProductUrl: 'https://www.sc.bank.in/credit-cards/ultimate-card/',
    issuerSourceUrls: ['https://www.sc.bank.in/credit-cards/ultimate-card/'],
    conditions: [
      'One international lounge visit per month, each requiring more than ₹20,000 of spend in the previous calendar month; 12 a year is the maximum.',
      'Whether stated fees include GST is not specified.',
    ],
  },
  {
    slug: 'indusind-pinnacle', catalogueAliases: [], names: ['indusind pinnacle', 'pinnacle world'],
    name: 'IndusInd Bank Pinnacle World Credit Card', issuer: 'IndusInd Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 0, joiningFeeInr: null, annualFeeWaiverSpendInr: null, forexMarkupPercent: 3.5,
    unverifiedFields: ['joining_fee_inr'],
    lounges: [{ scope: 'international', network: 'Priority Pass', visitsPerYear: null, visitsPerQuarter: 1, unlimited: false,
      sourceUrl: 'https://www.indusind.bank.in/in/en/personal/cards/credit-card/pinnacle-world-credit-card.html' }],
    issuerProductUrl: 'https://www.indusind.bank.in/in/en/personal/cards/credit-card/pinnacle-world-credit-card.html',
    issuerSourceUrls: [
      'https://www.indusind.bank.in/in/en/personal/cards/credit-card/pinnacle-world-credit-card.html',
      'https://www.indusind.bank.in/content/dam/indusind-corporate/schedule-of-charges/credit-cards/MITC_Premium.pdf',
    ],
    conditions: [
      'No annual fee. The joining fee is withheld: IndusInd\'s MITC lists both ₹15,000 and ₹5,000 without saying which applies.',
      'The 3.5% forex markup is the MITC rate for cards not named individually; Pinnacle is not named.',
    ],
  },
  {
    slug: 'au-zenith-plus', catalogueAliases: [], names: ['au zenith plus', 'zenith plus', 'zenith+'],
    name: 'AU Small Finance Bank Zenith+ Credit Card', issuer: 'AU Small Finance Bank', lastVerified: CHECKED, currentStatus: 'current',
    annualFeeInr: 4999, joiningFeeInr: 4999, annualFeeWaiverSpendInr: 800000, forexMarkupPercent: 0.99,
    unverifiedFields: [],
    lounges: [{ scope: 'international', network: 'Priority Pass', visitsPerYear: 16, visitsPerQuarter: 4, unlimited: false,
      sourceUrl: 'https://www.au.bank.in/personal-banking/credit-cards/zenith-plus-credit-card' }],
    issuerProductUrl: 'https://www.au.bank.in/personal-banking/credit-cards/zenith-plus-credit-card',
    issuerSourceUrls: ['https://www.au.bank.in/personal-banking/credit-cards/zenith-plus-credit-card'],
    conditions: [
      'Taxes are extra. Renewal fee waived on ₹8 lakh of net retail spend in the previous card anniversary year. Whether the forex markup is before GST is not stated.',
    ],
  },
]
