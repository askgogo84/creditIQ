# CreditIQ Card Data API — Technical Requirements Document (TRD)

**Reads with:** `01-PRD.md`, `05-Backend-Schema.md`. Stack is unchanged: Next.js App Router on Vercel project `credit-iq`, Supabase project `yazpphublutdodahfwvr`, Razorpay. **No new libraries.**

## 1. Architecture in one line
`/api/v1/*` route handlers authenticate a key, check the meter, call the **existing** `catalogueTools.<tool>.run()` from `lib/mcp/tools.ts` with `channel: 'api'`, then shape the HTTP response. The connector and the API share one engine, so a fix to one is a fix to both.

```
request ─▶ app/api/v1/<endpoint>/route.ts
            ├─ lib/data-api/auth.ts      key → {keyId, ownerId, env, plan}  (401/403)
            ├─ lib/data-api/meter.ts     per-minute rl_hit + monthly allowance (429/503)
            ├─ lib/data-api/params.ts    query/body → the tool's Zod schema    (400)
            ├─ catalogueTools.X.run(input, ctx)   (unchanged engine)
            ├─ lib/data-api/respond.ts   envelope + headers
            └─ lib/data-api/usage.ts     api_usage_hit RPC (after response, best effort)
```

## 2. Files
| Path | New/changed | Purpose |
|---|---|---|
| `lib/mcp/tools.ts` | changed (1 line) | `Channel` gains `'api'` |
| `lib/mcp/catalogue.ts` | unchanged | catalogue load + dedupe reused |
| `lib/data-api/plans.ts` | new | plan config: price ids, monthly calls, per-minute cap. Values `null` until founder sets them |
| `lib/data-api/keys.ts` | new | generate, hash, display-prefix |
| `lib/data-api/auth.ts` | new | parse `Authorization: Bearer`, look up by prefix, constant-time hash compare |
| `lib/data-api/meter.ts` | new | rate limit + allowance, fail closed |
| `lib/data-api/params.ts` | new | map URL params and bodies onto the tool schemas |
| `lib/data-api/respond.ts` | new | response envelope, error shape, headers |
| `lib/data-api/usage.ts` | new | record a call |
| `app/api/v1/cards/route.ts` … (8 routes) | new | thin handlers |
| `app/api/v1/keys/route.ts` | new | console: list, create, revoke (session-authed) |
| `app/api/v1/usage/route.ts` | new | console: usage summary |
| `app/developers/*` | new | home, pricing, docs, console pages |
| `supabase/migrations/<ts>_data_api.sql` | new | see `05-Backend-Schema.md` |

## 3. Keys
- Format: `ciq_test_` or `ciq_live_` + 32 random base62 characters from `crypto.randomBytes`.
- Stored: `key_prefix` = first 16 characters (shown in the console, used for lookup) and `key_hash` = HMAC-SHA256(full key, `CREDITIQ_API_KEY_PEPPER`). The full key is returned **once** at creation and never stored.
- Compare with `crypto.timingSafeEqual`.
- Test keys only see Sandbox limits, whatever the account's plan. Live keys need a paid plan.
- Revoke sets `revoked_at`; the auth lookup ignores revoked keys immediately (no cache longer than 60 s).

## 4. Metering
- **Abuse limit:** existing `rl_hit` RPC, key `api:min:<keyId>`, 60 s window, cap from `plans.ts`. Over cap: `429`, `Retry-After: 60`.
- **Allowance:** monthly calls per account (all keys of one env combined), counted in `api_usage_daily`. Over allowance: `429` with `error.code = "allowance_exhausted"` and the reset date.
- **Fail closed** (per `docs/PRICING-METER-DECISIONS.md` §A): if the allowance cannot be read within 1.5 s, return `503` `error.code = "meter_unavailable"` with the text "Couldn't verify your allowance, try again shortly." Never report a limit we could not measure. This is the opposite of `lib/rate-limit.ts`, which fails open; that is intentional for a paid product.
- Month boundary: 1st of the month 00:00 IST.

## 5. Response envelope
Success:
```json
{ "data": { ...exact tool result... }, "meta": { "requestId": "…", "asOf": "2026-12-16", "plan": "sandbox", "callsRemaining": 123 } }
```
Error:
```json
{ "error": { "code": "invalid_params", "message": "…", "details": [...] }, "meta": { "requestId": "…" } }
```
Codes: `unauthorized` 401, `key_revoked` 401, `live_key_requires_plan` 403, `invalid_params` 400, `not_found` 404, `rate_limited` 429, `allowance_exhausted` 429, `meter_unavailable` 503, `internal` 500.

Tool statuses `partial`, `not_found`, `insufficient_evidence` stay inside `data.status` with HTTP 200, the same as the connector. HTTP 404 is only for an unknown route or unknown `{slug}` path.

Headers: `Cache-Control: no-store` on all keyed responses; `X-Request-Id`; `X-RateLimit-Remaining`.

`creditIqUrl` links carry `utm_source=api&utm_medium=data_api&utm_campaign=creditiq_api` instead of the connector tags.

## 6. Input mapping
| Endpoint | Tool input |
|---|---|
| `GET /cards?query&category&maxAnnualFeeInr&limit` | same names |
| `GET /cards/compare?cards=a,b` | `{cards: ["a","b"]}` (2–4, comma-separated) |
| `GET /cards/{slug}/benefits` | `{card: slug}` |
| `GET /cards/{slug}/redemption?points` | `{card: slug, points}` |
| `GET /travel-cards?maxAnnualFeeInr&maxForexMarkupPercent&internationalLoungeRequired&verifiedOnly&limit` | tool input minus `verifiedOnly`, which filters `freshness === "dated"` afterwards |
| `GET /lounges?card&scope&maxAnnualFeeInr&limit` | same names |
| `POST /rewards/estimate` `{card, budget}` | same |
| `POST /cards/recommend` `{budget, maxAnnualFeeInr?, limit?}` | same |

Query strings are coerced (numbers, `true`/`false`) and then validated by the tool's own strict Zod schema, so the API rejects exactly what the connector rejects. Unknown params return `400`.

## 7. Security
- Keys only in `Authorization`; a key in the query string is rejected with `400` and never logged.
- Logs and telemetry record key id, endpoint, status, elapsed. Never the key, never the request body (budgets are spend figures).
- CORS: `/api/v1/*` sends no `Access-Control-Allow-Origin`. Browser calls are blocked on purpose (keys must stay on servers).
- Console routes use the existing Supabase session (`lib/api-auth.ts`) and only ever touch the caller's own rows.
- RLS on every new table; service role used only server-side.
- New env vars (Vercel dashboard → credit-iq → Settings → Environment Variables): `CREDITIQ_API_KEY_PEPPER` (random 32+ bytes), `CREDITIQ_DATA_API_ENABLED` (`true` to switch on in production; same pattern as `CREDITIQ_MCP_ENABLED`).

## 8. Performance
The engine reads the catalogue once per request today (connector pattern). Target p95 under 800 ms on Vercel `nodejs` runtime, `maxDuration = 10`. If p95 misses, add a 5-minute in-memory catalogue cache in phase 3. No CDN caching of keyed responses.

## 9. Testing
- Vitest per lib file; contract test that every endpoint returns byte-identical `data` to the matching connector tool for fixed fixtures.
- Meter tests: allowance unreadable → 503, never 429.
- Auth tests: revoked key, wrong env, timing-safe compare, key in query string.
- `npx tsc --noEmit` 0 errors before any commit.
