-- THE FOLLOW-UP: A WEEK MORE, BY ITSELF, A WEEK AFTER A TRIAL ENDS, FOR
-- SOMEBODY WHO CONNECTED A UNIT AND HAS NOT BOUGHT.
--
-- "I wanna update the trial email first. I don't wanna have to manually
-- approve people. So maybe on the second email for people that have
-- connected a unit, wait one week to see if they purchase, and then if not
-- send an email automatically, giving them the trial extended?" (Justin, 11
-- December 2026.)
--
-- So a second email. A trial that ENDED at least 7 days ago and at most 30,
-- whose account has connected a unit (trial_connected), has not bought, and
-- has never had an automatic week: the trial-nudge function adds a week
-- (extend_trial, 'auto', unchanged: one automatic week an account, ever) and
-- one email says so. Nobody is approved by hand. Which trials, by platform,
-- is the function's rule (shared/trial-rule.mjs followPlan: never an iPhone
-- or iPad's trial while FOLLOW_ON_IOS is false); this file says who is due.
--
-- Applied after 20261125_trial_extensions.sql, whose tables and functions it
-- reads and two of which it replaces (trial_nudge_due, owner_trials).
--
-- APPLY THIS BEFORE DEPLOYING THE NEW `trial-nudge`, which asks
-- trial_follows_due() every hour: on a database without it, the run's
-- second half fails (the first half, the last-day email, has gone by then).
--
-- extend_trial IS NOT CHANGED, and the schedule is not changed: the same
-- hourly call does both emails.
--
-- SERVICE ROLE ONLY, as the file before it: every function security definer
-- with an empty search_path and every name qualified, revoked from public,
-- anon and authenticated, granted to service_role alone.
set lock_timeout = '5s';

-- When the follow-up went (or was claimed to go), and what became of it:
--   'extend'   the week was added and the email went (or is going)
--   'owed'     the week was added, and the mail service turned the email
--              away: the next hour says the week and adds nothing
--   'refused'  the mail service refused this person's address; never tried again
alter table public.trials add column if not exists followed_at timestamptz;
alter table public.trials add column if not exists follow_kind text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'trials_follow_kind_check') then
    alter table public.trials add constraint trials_follow_kind_check check (follow_kind is null or follow_kind in ('extend', 'owed', 'refused'));
  end if;
end $$;

-- ------------------------------------------------------------ the last-day email

-- As 20261125_trial_extensions.sql has it, and one rule more: a trial that
-- has had the follow-up never gets the last-day email after it (its week
-- makes it end again, and its last day would come round).
create or replace function public.trial_nudge_due()
returns table (account_id uuid, email text, platform text, connected boolean, ends_at timestamptz, auto_extended_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.account_id,
    u.email::text,
    t.platform,
    public.trial_connected(t.account_id),
    t.ends_at,
    x.at
  from public.trials t
  join auth.users u on u.id = t.account_id
  left join lateral (
    select max(e.created_at) as at
    from public.trial_extensions e
    where e.account_id = t.account_id and e."by" = 'auto'
  ) x on true
  where t.nudged_at is null
    and t.followed_at is null
    and t.ends_at > now()
    and (t.ends_at <= now() + interval '24 hours' or x.at > now() - interval '2 days')
    and u.deleted_at is null
    and u.email_confirmed_at is not null
    and coalesce(u.email, '') <> ''
    and lower(u.email) not like '%@pair.fractal.newbold.cloud'
    and not exists (select 1 from public.entitlements p where p.account_id = t.account_id and p.active)
$$;

-- ------------------------------------------------------------ who is due the follow-up

-- WHO IS DUE THE FOLLOW-UP NOW. Only to a person, as the last-day email: a
-- confirmed address, not deleted, not a pairing code's hidden account, and
-- not somebody who has the full version. Then either:
--
--   never followed up, the trial ended between 7 and 30 days ago, the
--   account has connected a unit, and it has never had an automatic week
--
-- or a follow-up whose week was added and whose email the mail service
-- turned away ('owed'), its week added in the last two days (the week's own
-- time, as trial_nudge_due: a claim resets followed_at, so that would never
-- run out), with the trial running again: that email is still owed, and says
-- the week without adding one.
create or replace function public.trial_follow_due()
returns table (account_id uuid, email text, platform text, connected boolean, ends_at timestamptz, auto_extended_at timestamptz, owed boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.account_id,
    u.email::text,
    t.platform,
    public.trial_connected(t.account_id),
    t.ends_at,
    x.at,
    coalesce(t.follow_kind = 'owed', false)
  from public.trials t
  join auth.users u on u.id = t.account_id
  left join lateral (
    select max(e.created_at) as at
    from public.trial_extensions e
    where e.account_id = t.account_id and e."by" = 'auto'
  ) x on true
  where u.deleted_at is null
    and u.email_confirmed_at is not null
    and coalesce(u.email, '') <> ''
    and lower(u.email) not like '%@pair.fractal.newbold.cloud'
    and not exists (select 1 from public.entitlements p where p.account_id = t.account_id and p.active)
    and (
      (
        t.followed_at is null
        -- The platforms followPlan gives the week to: TRIAL_PLATFORMS less
        -- 'ios' while FOLLOW_ON_IOS is false (shared/trial-rule.mjs). THE TWO
        -- CHANGE TOGETHER: a row the rule answers 'none' is never claimed, so
        -- left in this list it would sit at the front for weeks and hold the
        -- places of trials that are due.
        and t.platform in ('android', 'web', 'computer')
        and t.ends_at <= now() - interval '7 days'
        and t.ends_at > now() - interval '30 days'
        and public.trial_connected(t.account_id)
        and x.at is null
      )
      or (
        t.follow_kind = 'owed'
        and x.at > now() - interval '2 days'
        and t.ends_at > now()
      )
    )
$$;

-- What the hourly run asks for: looks first (so "has a computer ever signed
-- in" is today's), then the due list, a few at a time, as trial_nudges_due:
-- an owed email first (its trial is running again, so by ends_at it would come
-- last, behind every trial still to follow up, and could miss its two days),
-- then the trial that ended first first.
create or replace function public.trial_follows_due(at_most integer default 25)
returns table (account_id uuid, email text, platform text, connected boolean, ends_at timestamptz, auto_extended_at timestamptz, owed boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform public.note_setup_facts();
  return query
    select d.account_id, d.email, d.platform, d.connected, d.ends_at, d.auto_extended_at, d.owed
    from public.trial_follow_due() d
    order by d.owed desc, d.ends_at
    limit least(greatest(coalesce(at_most, 25), 0), 50);
end;
$$;

-- ASKING IS CLAIMING, as claim_trial_nudge: true means the follow-up may go
-- now, and the row already says it went. The switch is read again here (the
-- trial email's one switch), at every email, so turned off in the middle of
-- a run it stops the rest of it. The rule is checked again at the moment of
-- asking (somebody who bought since the list was read gets nothing). Two
-- runs at once cannot both be told yes: the update's own where clause lands
-- only on a row not followed up yet, or one whose email is owed, and the
-- first update writes 'extend', so the second finds neither and is told no.
-- Claimed before the week and the email, so a crash after it is one email
-- missed, never one sent twice.
create or replace function public.claim_trial_follow(uid uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  claimed boolean;
begin
  if uid is null then
    return false;
  end if;
  if not public.trial_nudge_sending() then
    return false;
  end if;
  if not exists (select 1 from public.trial_follow_due() d where d.account_id = uid) then
    return false;
  end if;
  update public.trials t
    set followed_at = now(), follow_kind = 'extend'
    where t.account_id = uid and (t.followed_at is null or t.follow_kind = 'owed')
    returning true into claimed;
  return coalesce(claimed, false);
end;
$$;

-- What became of a claimed follow-up, when it is not what the claim said:
-- 'owed' when the week was added and the mail service turned the email away
-- (the next hour says it), 'refused' when the mail service refused this
-- person's address (kept, never tried again). Only on a row already claimed.
create or replace function public.note_trial_follow_kind(uid uuid, which text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.trials t
    set follow_kind = which
    where t.account_id = uid
      and t.followed_at is not null
      and which in ('extend', 'owed', 'refused')
$$;

-- The week was NOT added (the database said no: bought, had, none), so the
-- claim is taken back and nothing is held against them. Never used once the
-- week is in: then it is 'owed'. Only a claim of the last fifteen minutes
-- (the run that made it, seconds ago), never once a refusal or an owed email
-- is written, and never where an automatic week was added since the claim:
-- a row whose week landed must never read as never followed up (no
-- follow-up would then go, and the last-day email would say the week).
create or replace function public.release_trial_follow(uid uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.trials t
    set followed_at = null, follow_kind = null
    where t.account_id = uid
      and t.followed_at > now() - interval '15 minutes'
      and t.follow_kind is distinct from 'refused'
      and t.follow_kind is distinct from 'owed'
      and not exists (
        select 1 from public.trial_extensions e
        where e.account_id = uid and e."by" = 'auto' and e.created_at >= t.followed_at
      )
$$;

-- ------------------------------------------------------------ the list

-- Every trial, newest first, for Justin's Trials page and Sales, as
-- 20261125_trial_extensions.sql has it, and when the follow-up went and
-- what became of it (followed_at, follow_kind).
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
      'started_at', t.started_at,
      'ends_at', t.ends_at,
      'platform', t.platform,
      'source', t.source,
      'converted', coalesce(e.active, false) and e.source = 'revenuecat',
      'connected', public.trial_connected(t.account_id),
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
  ) x on true;
  return answer;
end;
$$;

-- ---------------------------------------------------------- who may call them

revoke all on function public.trial_nudge_due() from public, anon, authenticated;
revoke all on function public.trial_follow_due() from public, anon, authenticated;
revoke all on function public.trial_follows_due(integer) from public, anon, authenticated;
revoke all on function public.claim_trial_follow(uuid) from public, anon, authenticated;
revoke all on function public.note_trial_follow_kind(uuid, text) from public, anon, authenticated;
revoke all on function public.release_trial_follow(uuid) from public, anon, authenticated;
revoke all on function public.owner_trials() from public, anon, authenticated;

grant execute on function public.trial_nudge_due() to service_role;
grant execute on function public.trial_follow_due() to service_role;
grant execute on function public.trial_follows_due(integer) to service_role;
grant execute on function public.claim_trial_follow(uuid) to service_role;
grant execute on function public.note_trial_follow_kind(uuid, text) to service_role;
grant execute on function public.release_trial_follow(uuid) to service_role;
grant execute on function public.owner_trials() to service_role;
