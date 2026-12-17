# CreditIQ Card Data API — Product Requirements Document (PRD)

**Product:** CreditIQ Card Data API, a paid REST API over the same read-only card catalogue and issuer evidence that powers the CreditIQ connector in Claude and ChatGPT.
**Version:** v1 draft, 17 Dec 2026.
**Approved mock:** https://claude.ai/artifact/8g4iBTfYNrqPzeT3sGYa62 (Developer home, Pricing, Docs, API key and usage). Where this PRD and the mock disagree, raise it; do not silently pick one.
**Reads with:** `docs/connector/ISSUER-TERMS-2026-12-16.md`, `lib/mcp/tools.ts`, `docs/PRICING-METER-DECISIONS.md` (fail-closed meter rule).

## 1. Problem and thesis
Indian card data on the open web is copied, undated and often wrong. Brokers, fintech apps, expense tools and AI agents that want to talk about credit cards either scrape aggregators or ask a model to remember. Both are wrong often enough to hurt users.

CreditIQ already holds the better asset: card terms read from each issuer's own pages and MITC, dated, with the source URL kept, and with unknown fields returned as null rather than guessed. The connector proves the data works. The API sells the same honesty to developers.

**Thesis:** "A missing number is safer than a wrong one." Every field carries where it came from, when it was checked and whether it is still current.

## 2. Why this is the monetisation route
Both Claude and ChatGPT ban ads and paid placement inside connectors, and ChatGPT bans selling subscriptions in-app. The connector stays free and earns distribution. The API is a separate product, sold on creditiq.app, which those rules do not touch.

## 3. Users
| User | Need | Plan they land on |
|---|---|---|
| Brokers and wealth apps (Bullforce is the first likely one) | A cards and rewards section inside their app without building the data | Business or Data licence |
| AI agents and assistants (including AskGogo) | Grounded card answers, not model memory | Builder |
| Expense and finance tools | Forex and fee terms behind the cards staff carry | Builder or Business |
| Solo developers and students | Try it, build a prototype | Sandbox |

## 4. Goals (v1)
1. A developer can sign up, get a sandbox key and make a first successful call in under 5 minutes.
2. Eight endpoints that return exactly what the connector tools return for the same input. One engine, two front doors.
3. Every response carries provenance: `evidenceType`, `freshness`, `lastVerified`, source URLs, `disputedOrUnverifiedFields`.
4. Usage is metered per key per day and shown in the console. The allowance check fails closed with an honest error, never a fake "limit reached".
5. Paid plans bill through the existing Razorpay integration. Data licence is invoiced by contract.

## 5. Non-goals (v1)
- **No user data, ever.** The API answers questions about card products. It never accepts account numbers, statements, transactions or end-user identities.
- No credit eligibility or approval decisions. `recommend` is a cashback ranking, not underwriting.
- No paid placement, sponsored results or affiliate links in responses, on any plan.
- No write endpoints. Nothing is executed (no redemptions, transfers, applications).
- No personal wallet tool. `optimize_card_portfolio` stays connector-only and parked with sign-in.
- No webhook change alerts in v1 (see §8, decision D2).

## 6. Functional requirements
| # | Requirement | Engine |
|---|---|---|
| F1 | `GET /api/v1/cards` search by query, category, max fee | `search_credit_cards` |
| F2 | `GET /api/v1/cards/compare?cards=a,b[,c,d]` | `compare_credit_cards` |
| F3 | `GET /api/v1/cards/{slug}/benefits` | `check_card_benefits` |
| F4 | `GET /api/v1/cards/{slug}/redemption?points=` | `optimize_redemption` |
| F5 | `GET /api/v1/travel-cards` with `maxForexMarkupPercent`, `internationalLoungeRequired`, `maxAnnualFeeInr`, `verifiedOnly`, `limit` | `find_travel_card` + API filter |
| F6 | `GET /api/v1/lounges` with `card`, `scope`, `maxAnnualFeeInr`, `limit` | `check_lounge_access` |
| F7 | `POST /api/v1/rewards/estimate` body `{card, budget}` | `calculate_rewards` |
| F8 | `POST /api/v1/cards/recommend` body `{budget, maxAnnualFeeInr?, limit?}` | `recommend_credit_cards` |
| F9 | Bearer key auth; `ciq_test_` and `ciq_live_` prefixes | new |
| F10 | Console: sign in with existing CreditIQ account, create, view once, revoke keys | new |
| F11 | Console: usage this month, by endpoint, from real counters (empty state at 0) | new |
| F12 | Plan upgrade through Razorpay subscription | existing `app/api/razorpay` |
| F13 | Public docs pages for every endpoint, generated from the same Zod schemas | new |
| F14 | Terms: any displayed value must show its check date next to it | legal + docs |

`verifiedOnly=true` keeps only results with `freshness: "dated"`. It is the only API-level addition over the tool logic.

## 7. Plans
| Plan | Price | Calls | Key | Notes |
|---|---|---|---|---|
| Sandbox | Free | **[TO BE SET]** / month | test only | Rate limited, not for production |
| Builder | **₹[TO BE SET]** / month | **[TO BE SET]** | live | Email support |
| Business | **₹[TO BE SET]** / month | **[TO BE SET]** | live | Named contact, monthly bulk export (phase 4) |
| Data licence | By agreement | Contract | live | Daily export, branding terms, invoice |

Prices and limits are the founder's call. Code reads them from one config file; nothing is hard-coded in pages.

## 8. Decisions taken by default (change any of these before build)
| # | Decision | Default taken | Why |
|---|---|---|---|
| D1 | Plan names and a free Sandbox | Keep the four names; Sandbox stays free | Lowest-friction first call is the main conversion lever for developers |
| D2 | Change alerts on Builder and above | **Not in v1.** Pricing page shows "Planned" until a scheduled issuer re-check exists | Alerts promise ongoing re-checking work we do not do yet. Promising it now would be a false claim |
| D3 | Console login | Reuse the existing CreditIQ Supabase login | Console sessions are ordinary site sessions. This does not depend on the parked connector OAuth server |
| D4 | API host | v1 serves at `https://www.creditiq.app/api/v1/…`. `api.creditiq.app` is added later as a domain alias | Avoids a DNS change blocking launch. The mock shows the future host |

## 9. Success measures (first 90 days)
Counts only, measured from `api_usage_daily`; no targets invented here.
- Sandbox keys created; share that made at least one successful call within 24 h.
- Sandbox to paid conversions.
- Calls per endpoint; share returning `insufficient_evidence` or `not_found` (tells us where coverage is thin).

## 10. Risks
| Risk | Mitigation |
|---|---|
| A partner shows a stale value as current | Terms require showing the check date; `freshness` on every record; stale ranked last |
| Data coverage looks thin (18 issuer-verified cards today) | Say so on the site; the rest of the catalogue returns honestly labelled |
| Key leaks from a partner's mobile app | Docs and console say server-only; revoke in one click; leak scanning is phase 4 |
| Licensing someone else's data | We store facts read from issuer pages with links, not copied text. Get counsel to confirm the API terms before launch |
| A bank asks to pay for placement | Answer is no. It is written into the public FAQ and the terms |
