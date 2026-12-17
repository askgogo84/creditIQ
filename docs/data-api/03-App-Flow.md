# CreditIQ Card Data API — App Flow

**Reads with:** the approved mock (https://claude.ai/artifact/8g4iBTfYNrqPzeT3sGYa62). Each screen below names its mock artboard.

## 1. Pages and routes
| Page | Route | Mock artboard | Auth |
|---|---|---|---|
| Developer home | `/developers` | Developer home | public |
| Pricing | `/developers/pricing` | Pricing | public |
| Docs, one page per endpoint | `/developers/docs/[endpoint]` | Docs: find travel cards | public |
| Console | `/developers/console` | API key and usage | CreditIQ sign-in |

Main site footer and the connector landing page link to `/developers`.

## 2. Flow A: first call (Sandbox)
```
/developers ──"Start free in the sandbox"──▶ /developers/console
   │                                              │ not signed in
   │                                              ▼
   │                                   existing CreditIQ sign-in
   │                                   (returns to /developers/console)
   │                                              ▼
   │                          Step 1 Sign up: work email (prefilled), "what are you building",
   │                          accept API terms (required checkbox) ──▶ POST /api/v1/keys {env:"test"}
   │                                              ▼
   │                          Step 2 Your key: full key shown ONCE, Copy button
   │                                              ▼
   │                          Step 3 Usage: 0 calls, plan Sandbox, "Open the quickstart"
   ▼
/developers/docs/travel-cards  ──copy curl──▶ developer's terminal ──▶ GET /api/v1/travel-cards
                                                                         ▼
                                                    console usage shows the call within a minute
```
Rules:
- If the account already has a sandbox key, step 1 is skipped and the console opens on Usage.
- Leaving step 2 without copying shows nothing extra; the key cannot be shown again. The page says so before the user leaves.
- Max 5 active keys per env per account (prevents key sprawl).

## 3. Flow B: upgrade to a paid plan
```
Pricing "Start with Builder" ──▶ console (signed in) ──▶ plan picker
   ──▶ existing Razorpay subscription checkout (app/api/razorpay/create-subscription)
   ──▶ webhook verifies ──▶ api_accounts.plan = 'builder'
   ──▶ console offers "Create live key" ──▶ ciq_live_… shown once
```
- If the Razorpay webhook has not landed, the console shows "Payment received, activating your plan" and polls; it does not show the plan as active until the webhook writes it.
- Business uses the same path. Data licence ("Contact sales") opens a short form that emails the founder; no checkout.

## 4. Flow C: a call
```
Authorization header?            no  ─▶ 401 unauthorized
key found, not revoked?          no  ─▶ 401 key_revoked / unauthorized
live key and plan is paid?       no  ─▶ 403 live_key_requires_plan
per-minute cap ok?               no  ─▶ 429 rate_limited (Retry-After 60)
allowance readable?              no  ─▶ 503 meter_unavailable
allowance left?                  no  ─▶ 429 allowance_exhausted (resets 1st, 00:00 IST)
params valid for the tool?       no  ─▶ 400 invalid_params
run tool ─▶ 200 {data, meta} ─▶ record usage (best effort, after response)
```

## 5. Flow D: revoke
Console Keys table, Revoke → confirm in the page (no browser dialog) → `DELETE /api/v1/keys/{id}` → row shows "Revoked", calls with it return 401 within 60 s.

## 6. Flow E: allowance runs out
- At 80 % used: console banner, plus one email to the account email.
- At 100 %: calls return `allowance_exhausted`. Console shows the reset date and an Upgrade button. Nothing is silently throttled.

## 7. Empty and error states
| Place | State | Shows |
|---|---|---|
| Usage, no calls | empty | "No calls yet. Make your first request and it shows up here within a minute." |
| Usage, meter unreadable | error | "Couldn't load usage right now." Never a zero. |
| Keys, none | empty | "No keys yet" + Create key |
| Docs "Try it" | mock only in v1 | Shows the request it would send; live calls from docs are phase 4 |
| Plan price unset | config `null` | Pricing shows "[TO BE SET]" in draft builds; production build refuses to render pricing until set |
