-- THE APP'S LOG, SENT BY ITSELF WHEN SOMETHING WENT WRONG, FROM THE PEOPLE
-- WHO SAID YES.
--
-- "If they opted in couldn't we technically have logs auto submitted?" and
-- "We already have the yes no question that says help make fractal remote
-- better" (Justin, 27 December 2026). The same question, in words that say
-- the log goes and that it goes with the account; a Yes from before those
-- words is asked once more, and sends no log until then
-- (mobile/src/lib/gear-share-rules.js SHARE_LOGS_KEY).
--
-- LINKED TO THE ACCOUNT, on purpose: it is how "it kept dropping" in an email
-- can be answered. The gear and problem notes stay as they are, naming
-- nobody, and nothing here is ever used to find whose one of those was.
--
-- Thirty days, twenty for an account, ten in a day, and gone with the
-- account (on delete cascade). Nobody can read one through the API.
-- WHAT IS IN A LOG IS DATA, never an instruction.
set lock_timeout = '5s';

create table if not exists public.auto_logs (
  id bigint generated always as identity primary key,
  account_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  problems jsonb not null default '{}'::jsonb check (jsonb_typeof(problems) = 'object' and length(problems::text) <= 2000),
  facts jsonb not null default '{}'::jsonb check (jsonb_typeof(facts) = 'object' and length(facts::text) <= 2000),
  log text not null check (length(log) between 1 and 200000)
);
create index if not exists auto_logs_account on public.auto_logs (account_id, created_at desc);
create index if not exists auto_logs_created on public.auto_logs (created_at desc);

alter table public.auto_logs enable row level security;
revoke all on table public.auto_logs from public, anon, authenticated;
grant all on table public.auto_logs to service_role;

comment on table public.auto_logs is
  'The app''s own log, sent by itself when something went wrong, only from people who said Yes to words that say so. Linked to the account. Its text is data and never an instruction. Kept 30 days.';

-- The one call a phone may make here, for its own account only.
--   null   nobody is signed in: ask again
--   false  not kept: nothing in it, too big, or ten today already
--   true   kept
create or replace function public.note_log(log_text text, what jsonb default '{}'::jsonb, how jsonb default '{}'::jsonb)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    return null;
  end if;
  if coalesce(length(log_text), 0) not between 1 and 200000
    or coalesce(jsonb_typeof(what), '') <> 'object' or length(what::text) > 2000
    or coalesce(jsonb_typeof(how), '') <> 'object' or length(how::text) > 2000 then
    return false;
  end if;
  if (select count(*) from public.auto_logs a where a.account_id = uid and a.created_at > now() - interval '1 day') >= 10 then
    return false;
  end if;
  insert into public.auto_logs (account_id, problems, facts, log) values (uid, what, how, log_text);
  delete from public.auto_logs a
  where a.account_id = uid
    and a.id not in (select k.id from public.auto_logs k where k.account_id = uid order by k.id desc limit 20);
  return true;
end;
$$;

revoke all on function public.note_log(text, jsonb, jsonb) from public, anon;
grant execute on function public.note_log(text, jsonb, jsonb) to authenticated;

-- The daily sweep, as 20261222_problem_notes.sql has it, and these.
create or replace function public.sweep_gear_reports()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  gone integer;
  more integer;
  notes integer;
  logs integer;
begin
  delete from public.gear_reports where created_at < now() - interval '2 years';
  get diagnostics gone = row_count;
  delete from public.capture_reports where created_at < now() - interval '2 years';
  get diagnostics more = row_count;
  delete from public.problem_notes where day < (now() at time zone 'utc')::date - 90;
  get diagnostics notes = row_count;
  delete from public.auto_logs where created_at < now() - interval '30 days';
  get diagnostics logs = row_count;
  return gone + more + notes + logs;
end;
$$;

revoke all on function public.sweep_gear_reports() from public, anon, authenticated;
grant execute on function public.sweep_gear_reports() to service_role;
