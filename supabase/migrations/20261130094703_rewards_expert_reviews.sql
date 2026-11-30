create table public.rewards_expert_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null check (topic in ('portfolio','milestones','redemption')),
  card_slugs text[] not null default '{}' check (cardinality(card_slugs) <= 4),
  status text not null default 'requested' check (status in ('requested','replied')),
  response text check (response is null or char_length(response) between 1 and 2000),
  created_at timestamptz not null default now(),
  replied_at timestamptz,
  check ((status = 'requested' and response is null and replied_at is null)
    or (status = 'replied' and response is not null and replied_at is not null))
);

create index rewards_reviews_owner_created on public.rewards_expert_reviews (user_id, created_at desc);
create index rewards_reviews_queue on public.rewards_expert_reviews (created_at, id) where status = 'requested';
create unique index rewards_reviews_one_pending on public.rewards_expert_reviews (user_id) where status = 'requested';
alter table public.rewards_expert_reviews enable row level security;
revoke all on public.rewards_expert_reviews from public, anon, authenticated;
grant select, insert, update, delete on public.rewards_expert_reviews to service_role;
