create table public.reward_actions (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null,
  kind text not null check (kind in ('bill', 'waiver', 'milestone', 'expiry')),
  label text not null check (
    label = btrim(label) and char_length(label) between 1 and 80
    and label !~ '[[:cntrl:]]'
    and label !~ '([0-9][ -]*){12,}'
  ),
  due_date date not null check (due_date between date '2000-01-01' and date '2099-12-31'),
  amount integer check (amount between 0 and 100000000),
  target integer check (target between 1 and 100000000),
  complete boolean not null default false,
  revision integer not null default 0 check (revision >= 0),
  primary key (user_id, id),
  check (
    (kind in ('waiver', 'milestone') and target is not null and amount is not null)
    or (kind in ('bill', 'expiry') and target is null)
  )
);

create index reward_actions_by_date on public.reward_actions (user_id, due_date, id);
alter table public.reward_actions enable row level security;
revoke all on public.reward_actions from anon, authenticated, public;
grant select, delete on public.reward_actions to authenticated;
grant insert (id, kind, label, due_date, amount, target) on public.reward_actions to authenticated;
grant update (kind, label, due_date, amount, target, complete, revision) on public.reward_actions to authenticated;

create policy "Read own rewards actions" on public.reward_actions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own rewards actions" on public.reward_actions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own rewards actions" on public.reward_actions
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own rewards actions" on public.reward_actions
  for delete to authenticated using ((select auth.uid()) = user_id);
