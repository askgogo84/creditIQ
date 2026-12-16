# Connector issuer-terms check — 16 Dec 2026

Why this exists: on 16 Dec 2026 the CreditIQ connector was published to the Claude directory.
A sweep of all eight public tools that morning found it returning a ₹30,000 card as free, a
card discontinued the previous day as current, two Infinias and two Emeraldes per search, and
**zero results** for an ordinary travel query (international lounge + forex markup ≤ 2%).

## Root causes (code)

| Symptom | Cause | Fix |
|---|---|---|
| Verified Infinia forex (2%, checked 29 Nov) returned as `null`, "disputed" | Only `compare_credit_cards` consulted `CARD_ISSUER_COMPARISON`; every other tool read the stale catalogue row through `describe()` | `describe()` prefers a dated issuer snapshot, so all eight tools inherit it |
| `find_travel_card` returned nothing for ≤2% + international lounge | Nearly every premium card's forex was null (seed/DB disagreement or a `0` placeholder) | Issuer-verified forex for 16 cards (below) |
| Two Infinias, two Emeraldes in one search | Live path never applied the website's own dedupe (`canonicalCardSlug`, `uniqueCatalogueRoutes`) | `dedupeLiveCatalogue()` — follows declared aliases only, never guesses identity |
| Axis Vistara Infinite shown as current | Discontinued by Axis for spends after 15 Dec 2026 | Issuer-stated discontinuation retires it from search, travel and recommendations; a direct lookup still answers, as `legacy_or_inactive` |

## Corrections the issuer data forced (catalogue → issuer)

| Card | Field | Connector said (16 Dec AM) | Issuer says |
|---|---|---|---|
| Axis Magnus for Burgundy | annual / joining fee | ₹0 / ₹0 | **₹30,000 / ₹30,000**, waived above ₹30 lakh spend |
| HDFC Diners Club Privilege | annual / joining fee | ₹2,500 | **₹1,000** |
| ICICI Emeralde Private Metal | annual fee | ₹12,000 (DB twin row) | **₹12,499** |
| IndusInd Pinnacle | forex | 1.8% (seed) | **3.5%** (MITC rate for cards not named individually) |
| AU Zenith+ | forex | 2% (seed) | **0.99%** |
| ICICI Emeralde Private Metal | forex | 1.5% (seed) | **2%** |

## Verified and now served (lib/data/card-issuer-travel-terms.ts)

HDFC Regalia Gold · HDFC Diners Club Black (Metal Edition) · HDFC Diners Club Privilege ·
Marriott Bonvoy HDFC · Tata Neu Infinity HDFC · Axis Magnus for Burgundy · Axis Atlas ·
Axis Reserve · Axis Vistara Infinite (discontinued) · ICICI Emeralde Private Metal ·
ICICI Sapphiro · SBI Card ELITE · IDFC FIRST Wealth · Standard Chartered Ultimate ·
IndusInd Pinnacle · AU Zenith+. Every value has an issuer URL; see the file.

## Checked but NOT confirmed — shown as unknown, never back-filled

- **IDFC FIRST Wealth forex** — IDFC's own pages state both 0% and 1.5% (+GST). MITC not read.
- **Marriott Bonvoy HDFC forex, Tata Neu Infinity forex** — current HDFC pages don't state it; the
  only figures (3.5%, 2%) are on older undated HDFC pages.
- **IndusInd Pinnacle joining fee** — MITC lists ₹15,000 and ₹5,000 without saying which applies.
- **Axis Magnus for Burgundy lounge** — only Burgundy-specific text predates the 20 June 2025 T&C
  update, and its guest-visit count (8) disagrees with the product page (4). Burgundy T&C PDF unread.
- **SC Ultimate, RBL World Safari renewal waiver** — not stated by the issuer.

## Verified but NOT in the catalogue (connector can't serve them yet)

| Card | Fees (join / annual) | Waiver | Forex | International lounge |
|---|---|---|---|---|
| SBI AURUM | ₹9,999 / ₹9,999 | ₹12 lakh | 1.99% | DreamFolks, unlimited |
| Kotak White Reserve | ₹12,500 / ₹12,500 | ₹10 lakh | 2% | Priority Pass, unlimited (new-applicant status unconfirmed) |
| IndusInd Avios Visa Infinite | ₹10,000 / ₹5,000 | none | 3.5% (1.5% at one chosen destination) | Priority Pass, 2/quarter |
| HSBC TravelOne | ₹4,999 / ₹4,999 | ₹8 lakh | 3.5% | LoungeKey, 4/year |
| BOBCARD Etihad Guest Premium | ₹5,000 / ₹5,000 | ₹5 lakh | 0% | stated, no network or count |
| RBL World Safari | ₹3,000 / ₹3,000 | not stated | 0% | Priority Pass, 2/year |

Sources are in the research transcripts; re-read before adding any of these rows.

## Left out entirely

- **YES BANK Marquee** — no issuer page or MITC reachable; only aggregators. Every field unknown.
- **HSBC Premier** — only an MITC printed 11/2023 was reachable; its lounge terms expired 31 Dec 2024.

## Blocked: Diners Black airline transfers

HDFC publishes Diners Black transfer partners only behind the SmartBuy login. The one public HDFC
document (Rewards Redemption Form) names KrisFlyer 1:1 only, is undated, and uses the pre-Metal
card name; a blog reports three partners moved to 2:1 from 15 Jan 2024. Nothing was stored.
**To unblock:** capture the logged-in Diners Black transfer-partner page the way the Infinia page
was captured on 31 Aug 2026 (`lib/data/hdfc-transfer-partners.ts`), then build rails from it.

## Caveats on the evidence

- Issuer pages were read through a text-extracting fetch; several came from cached copies dated
  mid-Oct to mid-Dec 2026. The Axis Burgundy ₹30,000 fee was re-read independently and matched
  verbatim. A human should open the MITC PDFs once before relying on any single figure.
- Snapshots count for 180 days. After **mid-June 2027** these cards fall back to the catalogue
  and read `stale` again unless re-checked — by design, so nothing ages into false confidence.
- The website reads the Supabase rows, not this file, so it still shows the old values.
  `catalogue-corrections-2026-12-16.sql` corrects them — **not run**; review it first.
