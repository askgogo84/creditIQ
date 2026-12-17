# CreditIQ Card Data API — Implementation Plan

**Rule:** one phase per PR. Branch → PR → founder checks the preview on his phone → founder merges. `npx tsc --noEmit` 0 errors and vitest green before every commit. Scope `git add` to named files.

## Before phase 1 (founder)
| # | Action | Where |
|---|---|---|
| B1 | Set Sandbox/Builder/Business prices and call limits | reply in chat; goes into `lib/data-api/plans.ts` |
| B2 | Confirm or change PRD defaults D1–D4 | reply in chat |
| B3 | Create `CREDITIQ_API_KEY_PEPPER` (32+ random bytes) in Production and Preview | Vercel dashboard → credit-iq → Settings → Environment Variables |
| B4 | API terms reviewed by counsel (no paid placement, show check date, no user data, server-only keys) | outside |

Phases 1–3 can start before B1 and B4; the API stays switched off in production until both are done.

## Phase 1: schema and engine wiring (no public surface)
- Migration `<ts>_data_api.sql` from `05-Backend-Schema.md` (founder runs it in Supabase SQL editor, project `yazpphublutdodahfwvr`).
- `Channel` gains `'api'`; UTM tags for api.
- `lib/data-api/{plans,keys,auth,meter,params,respond,usage}.ts` with unit tests.
- Contract test: every endpoint's `data` equals the connector tool output for fixtures.
- **Done when:** tests green, tsc 0, no route exposed.

## Phase 2: the eight endpoints
- `app/api/v1/{cards, cards/compare, cards/[slug]/benefits, cards/[slug]/redemption, travel-cards, lounges, rewards/estimate, cards/recommend}/route.ts`.
- Behind `CREDITIQ_DATA_API_ENABLED` (off in production, on in preview).
- **Done when:** on the preview, a test key created by script returns the same Magnus for Burgundy values as the connector; revoked key → 401; meter unreadable → 503.

## Phase 3: console
- `/developers/console`: sign-in gate, sign-up step, key reveal once, usage, keys table, revoke.
- `app/api/v1/keys` and `app/api/v1/usage` (session-authed).
- **Done when:** on the preview at 375 px: sign up → copy key → curl → usage shows 1 call within a minute.

## Phase 4: public pages
- `/developers`, `/developers/pricing`, `/developers/docs/[endpoint]` built from the mock. Docs params generated from the Zod schemas.
- Change-alert row shows "Planned" (PRD D2). Code samples use `www.creditiq.app/api/v1` (D4).
- Footer link from the main site and from the connector landing page.
- **Done when:** pages match the mock on phone and desktop; no `[TO BE SET]` left in a production build.

## Phase 5: paid plans
- Plan picker → existing Razorpay subscription flow; webhook writes `api_accounts.plan`.
- Live keys only on paid plans. 80 % usage email.
- **Done when:** a Razorpay test-mode subscription on the preview upgrades the account and allows a live key.

## Phase 6: launch switch (founder)
- Set `CREDITIQ_DATA_API_ENABLED=true` in Production (Vercel dashboard).
- Announce on the connector landing page and to Bullforce.

## Later (not v1)
- `api.creditiq.app` domain alias.
- Scheduled issuer re-check, then change alerts (email, then webhooks).
- Monthly and daily bulk exports for Business and Data licence.
- Live "Try it" in docs with a docs-only key.
- Leaked-key scanning, usage-data retention cron.

## What to test after each phase
Each PR description carries the exact preview link, the curl lines to paste in **PowerShell** and the expected result for each line.

## Risks to watch in review
| Risk | Check |
|---|---|
| Engine change breaks the connector | Contract test + existing `lib/mcp/connector.test.ts` must stay green |
| Meter fails open by copy-paste from `lib/rate-limit.ts` | Explicit test: allowance read failure returns 503 |
| Key logged by accident | Grep the PR for `authorization` in logs; telemetry writes key id only |
| Unset limits shipped | Production guard refuses to enable with null plan values |
