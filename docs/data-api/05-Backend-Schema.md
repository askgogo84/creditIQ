# CreditIQ Card Data API — Backend Schema

**Supabase project:** `yazpphublutdodahfwvr` (CreditIQ Consumer). Not AskGogo's `qenhjcooyecmatwducpu`.
**Migration file:** `supabase/migrations/<timestamp>_data_api.sql`. Draft only; run by the founder in the Supabase SQL editor after review.

No card data tables change. The API reads the same catalogue and in-repo issuer evidence as the connector. Only accounts, keys and usage are new.

## 1. Tables

### `api_accounts`: one row per CreditIQ user who opens the console
| Column | Type | Notes |
|---|---|---|
| `user_id` | `uuid` PK, FK `auth.users(id)` on delete cascade | |
| `plan` | `text` not null default `'sandbox'` | check in (`sandbox`,`builder`,`business`,`licence`) |
| `use_case` | `text` | "what are you building", max 300 chars |
| `terms_accepted_at` | `timestamptz` not null | |
| `terms_version` | `text` not null | e.g. `2026-12-v1` |
| `razorpay_subscription_id` | `text` | null on sandbox |
| `plan_updated_at` | `timestamptz` | |
| `created_at` | `timestamptz` default `now()` | |

### `api_keys`
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK default `gen_random_uuid()` | |
| `user_id` | `uuid` not null FK `api_accounts(user_id)` on delete cascade | |
| `env` | `text` not null | check in (`test`,`live`) |
| `name` | `text` | optional label |
| `key_prefix` | `text` not null unique | first 16 chars, for lookup and display |
| `key_hash` | `text` not null | HMAC-SHA256 hex with server pepper. Never the key |
| `created_at` | `timestamptz` default `now()` | |
| `last_used_at` | `timestamptz` | updated at most once a minute |
| `revoked_at` | `timestamptz` | null = active |

Index: `(user_id, env) where revoked_at is null`.

### `api_usage_daily`
| Column | Type | Notes |
|---|---|---|
| `key_id` | `uuid` FK `api_keys(id)` on delete cascade | |
| `day` | `date` | IST calendar day |
| `endpoint` | `text` | e.g. `travel-cards` |
| `calls` | `integer` not null default 0 | |
| `errors` | `integer` not null default 0 | 4xx/5xx returned |
| PK | `(key_id, day, endpoint)` | |

No request bodies, no IPs, no end-user anything.

## 2. Functions
```sql
-- Atomic increment, service role only.
create function public.api_usage_hit(p_key uuid, p_endpoint text, p_error boolean)
returns void language sql security definer set search_path = public as $$
  insert into api_usage_daily(key_id, day, endpoint, calls, errors)
  values (p_key, (now() at time zone 'Asia/Kolkata')::date, p_endpoint, 1, case when p_error then 1 else 0 end)
  on conflict (key_id, day, endpoint)
  do update set calls = api_usage_daily.calls + 1,
                errors = api_usage_daily.errors + excluded.errors;
$$;
revoke all on function public.api_usage_hit(uuid, text, boolean) from public, anon, authenticated;

-- Month-to-date calls for one account and env, for the allowance check.
create function public.api_month_calls(p_user uuid, p_env text)
returns bigint language sql stable security definer set search_path = public as $$
  select coalesce(sum(u.calls), 0)
  from api_usage_daily u join api_keys k on k.id = u.key_id
  where k.user_id = p_user and k.env = p_env
    and u.day >= date_trunc('month', now() at time zone 'Asia/Kolkata')::date;
$$;
revoke all on function public.api_month_calls(uuid, text) from public, anon, authenticated;
```
The per-minute cap reuses the existing `rl_hit` RPC; no new table for that.

## 3. Row-level security
```sql
alter table api_accounts enable row level security;
alter table api_keys enable row level security;
alter table api_usage_daily enable row level security;

create policy "own account read" on api_accounts for select using (auth.uid() = user_id);
create policy "own keys read"    on api_keys     for select using (auth.uid() = user_id);
create policy "own usage read"   on api_usage_daily for select
  using (exists (select 1 from api_keys k where k.id = key_id and k.user_id = auth.uid()));
-- No insert/update/delete policies: all writes go through server routes with the service role.
```
Signed-in users can read their own rows. `key_hash` is readable by its owner but is useless without the pepper. To be stricter, expose keys to the console only through a view without `key_hash`. **Recommended; included in the migration.**

```sql
create view api_keys_public with (security_invoker = true) as
  select id, user_id, env, name, key_prefix, created_at, last_used_at, revoked_at from api_keys;
revoke select on api_keys from authenticated;
grant select on api_keys_public to authenticated;
```

## 4. Plan config (code, not DB)
`lib/data-api/plans.ts`:
```ts
export const PLANS = {
  sandbox:  { monthlyCalls: null, perMinute: null, razorpayPlanId: null, liveKeys: false },
  builder:  { monthlyCalls: null, perMinute: null, razorpayPlanId: null, liveKeys: true },
  business: { monthlyCalls: null, perMinute: null, razorpayPlanId: null, liveKeys: true },
  licence:  { monthlyCalls: null, perMinute: null, razorpayPlanId: null, liveKeys: true },
} as const
```
`null` means "not set". Production refuses to enable the API while any `monthlyCalls` or `perMinute` is null, so nothing ships with a guessed limit.

## 5. Data retention
`api_usage_daily`: keep 24 months, then delete (cron, phase 4). Keys: hard-deleted with the account. Account deletion uses the existing delete-account flow, extended to cascade these tables.
