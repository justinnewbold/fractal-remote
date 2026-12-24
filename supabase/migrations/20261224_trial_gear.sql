-- WHICH UNIT A FREE TRIAL IS BEING TRIED WITH, AND THE NAME ON ITS ACCOUNT.
--
-- "Yes build the trial to show the unit and Bluetooth adapter. Also add their
-- names if they have them entered on their profile." (Justin, 24 December
-- 2026, after a trial's reply said Bluetooth was slow and nothing could say
-- which unit or adapter it was about.) Applied after
-- 20261211_trial_follow.sql, whose owner_trials it replaces.
--
-- The phone says it itself (mobile/src/lib/trialGear.js), signed in, while a
-- trial is running and a real unit is answering: the unit's name, how it is
-- connected, and the adapter's or the cable's name. Nothing else about the
-- unit, the presets or the phone. IT IS LINKED TO THE ACCOUNT, on purpose, and
-- the privacy page says so under "The free trial".
--
-- NOT THE GEAR NOTES (gear_reports) OR THE PROBLEM NOTES (problem_notes),
-- which name nobody and stay that way: nothing here reads them, and nothing
-- here is ever put beside them to find whose one was.
--
-- ONLY FOR A TRIAL. The server checks it itself: an account whose trial is
-- not running, or that has the full version, has nothing written down,
-- whatever a phone sends. Six at most for an account, the latest seen; and it
-- hangs off the account (on delete cascade), so Delete account clears it with
-- nothing changed in the function that deletes.
set lock_timeout = '5s';

create table if not exists public.trial_gear (
  account_id uuid not null references auth.users (id) on delete cascade,
  unit text not null check (char_length(unit) between 1 and 40),
  via text not null check (via in ('bluetooth', 'usb', 'computer')),
  adapter text not null default '' check (char_length(adapter) <= 80),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (account_id, unit, via, adapter)
);

alter table public.trial_gear enable row level security;
revoke all on table public.trial_gear from public, anon, authenticated;
grant all on table public.trial_gear to service_role;

-- THE ONE CALL A PHONE MAY MAKE HERE. Security definer so it can write a
-- table nobody else can touch, and only ever for the caller's own account.
--   null   nobody is signed in: ask again
--   false  not kept: no trial running, the full version, or nothing usable
--   true   kept
create or replace function public.note_trial_gear(unit_name text, how text, adapter_name text default null)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  u text := left(btrim(regexp_replace(coalesce(unit_name, ''), '[[:cntrl:][:space:]]+', ' ', 'g')), 40);
  a text := left(btrim(regexp_replace(coalesce(adapter_name, ''), '[[:cntrl:][:space:]]+', ' ', 'g')), 80);
begin
  if uid is null then
    return null;
  end if;
  if u = '' or how is null or how not in ('bluetooth', 'usb', 'computer') then
    return false;
  end if;
  if not exists (select 1 from public.trials t where t.account_id = uid and t.ends_at > now())
    or exists (select 1 from public.entitlements e where e.account_id = uid and e.active) then
    return false;
  end if;
  -- A computer has no adapter to name, whatever was sent.
  if how = 'computer' then
    a := '';
  end if;
  insert into public.trial_gear as g (account_id, unit, via, adapter)
  values (uid, u, how, a)
  on conflict (account_id, unit, via, adapter) do update set last_seen_at = now();
  delete from public.trial_gear g
  where g.account_id = uid
    and (g.unit, g.via, g.adapter) not in (
      select k.unit, k.via, k.adapter
      from public.trial_gear k
      where k.account_id = uid
      order by k.last_seen_at desc, k.first_seen_at desc
      limit 6
    );
  return true;
end;
$$;

revoke all on function public.note_trial_gear(text, text, text) from public, anon;
grant execute on function public.note_trial_gear(text, text, text) to authenticated;

-- THE TRIALS PAGE'S LIST, as 20261211_trial_follow.sql has it, and two fields
-- more: `name`, the first and last name on the account ('' for none; the two
-- keys are shared/account-name.mjs NAME_KEYS), and `gear`, what is above, the
-- latest first. grant-access hands each row on as it comes, so the function
-- needs no redeploy for this.
create or replace function public.owner_trials()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  answer jsonb;
begin
  begin
    perform public.note_setup_facts();
  exception when others then
    raise log 'owner_trials: could not look for computers first: %', sqlerrm;
  end;
  select coalesce(jsonb_agg(jsonb_build_object(
      'email', u.email,
      'name', btrim(regexp_replace(concat_ws(' ', u.raw_user_meta_data ->> 'first_name', u.raw_user_meta_data ->> 'last_name'), '\s+', ' ', 'g')),
      'started_at', t.started_at,
      'ends_at', t.ends_at,
      'platform', t.platform,
      'source', t.source,
      'converted', coalesce(e.active, false) and e.source = 'revenuecat',
      'connected', public.trial_connected(t.account_id),
      'gear', coalesce(g.list, '[]'::jsonb),
      'nudged_at', t.nudged_at,
      'nudge_kind', t.nudge_kind,
      'followed_at', t.followed_at,
      'follow_kind', t.follow_kind,
      'extended_days', coalesce(x.days, 0),
      'extended_by', x.latest_by,
      'extended_at', x.latest_at
    ) order by t.started_at desc), '[]'::jsonb)
  into answer
  from (select * from public.trials order by started_at desc limit 500) t
  join auth.users u on u.id = t.account_id
  left join public.entitlements e on e.account_id = t.account_id
  left join lateral (
    select
      sum(n.days)::integer as days,
      (array_agg(n."by" order by n.created_at desc))[1] as latest_by,
      max(n.created_at) as latest_at
    from public.trial_extensions n
    where n.account_id = t.account_id
  ) x on true
  left join lateral (
    select jsonb_agg(jsonb_build_object('unit', k.unit, 'via', k.via, 'adapter', k.adapter, 'at', k.last_seen_at) order by k.last_seen_at desc) as list
    from public.trial_gear k
    where k.account_id = t.account_id
  ) g on true;
  return answer;
end;
$$;

revoke all on function public.owner_trials() from public, anon, authenticated;
grant execute on function public.owner_trials() to service_role;
