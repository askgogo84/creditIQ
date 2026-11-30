alter table public.reward_actions
  add column notify boolean not null default false;

grant insert (notify), update (notify) on public.reward_actions to authenticated;
grant select on public.reward_actions to service_role;

create index reward_actions_active_alerts on public.reward_actions (due_date)
  where notify and not complete;

create function public.enqueue_reward_alerts(
  p_today date default (now() at time zone 'Asia/Kolkata')::date
) returns integer
language sql
security invoker
set search_path = ''
as $$
  with due as (
    select user_id, id, kind, due_date,
      case when due_date = p_today then 0 when due_date = p_today + 1 then 1 else 7 end as lead_days
    from public.reward_actions
    where notify and not complete and due_date between p_today and p_today + 7
  ), sent as (
    insert into public.user_notifications
      (user_id, type, title, body, href, severity, source_type, source_ref, fingerprint)
    select user_id, 'REWARD_ACTION',
      case kind
        when 'bill' then 'Card bill reminder'
        when 'waiver' then 'Fee-waiver reminder'
        when 'milestone' then 'Spend milestone reminder'
        else 'Points expiry reminder'
      end,
      case lead_days
        when 0 then 'A date you track is today. Open Rewards to review it.'
        when 1 then 'A date you track is tomorrow. Open Rewards to review it.'
        else 'A date you track is within the next week. Open Rewards to review it.'
      end,
      '/rewards#dates',
      case when lead_days < 2 then 'WARNING' else 'INFO' end,
      'REWARD_ACTION', id::text,
      concat('reward:', id, ':', due_date, ':', kind, ':', lead_days)
    from due
    on conflict (user_id, fingerprint) where fingerprint is not null do nothing
    returning 1
  )
  select count(*)::integer from sent;
$$;

revoke all on function public.enqueue_reward_alerts(date) from public, anon, authenticated;
grant execute on function public.enqueue_reward_alerts(date) to service_role;
