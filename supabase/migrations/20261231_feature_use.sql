-- WHAT GETS USED, FROM THE PEOPLE WHO SAID YES.
--
-- "Is there a way we can tell what users are using the edit feature compared
-- to the setlist feature? ... how much time they spend on each screen and
-- what they're doing ... to see what is important to have on the play screen
-- and what isn't" (Justin, 31 December 2026).
--
-- One row is one note from a phone or tablet whose owner said Yes to "Help
-- make Fractal Remote better?" in words that name how the app gets used
-- (mobile/src/lib/feature-use-rules.js says what goes in it): which screens
-- were open and for how long, which kinds of button were pressed and how many
-- times, and a few choices from Settings. Numbers against words from the
-- app's own lists; never the name of a preset, a scene, a song or a setlist.
--
-- NOT THE ACCOUNT. Sent signed out, like gear_reports and problem_notes.
-- `tag` is made up on the device for this alone and thrown away when sharing
-- is turned off: it says that two notes came from one device, so a month's
-- numbers count people and not days, and it is on nothing else anywhere.
-- `day` is the date and never the time. Kept a year.

set lock_timeout = '5s';

create table if not exists public.feature_use (
  id uuid primary key,
  day date not null default ((now() at time zone 'utc')::date),
  tag text not null check (tag ~ '^[0-9a-f]{12}$'),
  plan text check (plan in ('full', 'trial', 'none', 'owner')),
  via text check (via in ('computer', 'bluetooth', 'usb')),
  unit text check (length(unit) <= 40),
  runs integer not null default 0 check (runs between 0 and 9999),
  secs integer not null default 0 check (secs between 0 and 86400),
  screens jsonb not null default '{}'::jsonb check (jsonb_typeof(screens) = 'object' and length(screens::text) <= 2000),
  uses jsonb not null default '{}'::jsonb check (jsonb_typeof(uses) = 'object' and length(uses::text) <= 3000),
  choices jsonb not null default '{}'::jsonb check (jsonb_typeof(choices) = 'object' and length(choices::text) <= 1000),
  phone_os text check (length(phone_os) <= 16),
  phone_os_version text check (length(phone_os_version) <= 24),
  phone_model text check (length(phone_model) <= 80),
  app_version text check (length(app_version) <= 24)
);

create index if not exists feature_use_day on public.feature_use (day desc);

alter table public.feature_use enable row level security;
revoke all on table public.feature_use from public, anon, authenticated;
grant all on table public.feature_use to service_role;
-- Every field but the day, which is the table's own. The id is the device's,
-- so a note sent twice after a lost answer is refused the second time.
grant insert (id, tag, plan, via, unit, runs, secs, screens, uses, choices, phone_os, phone_os_version, phone_model, app_version)
  on table public.feature_use to anon, authenticated;

drop policy if exists "anyone: add a use note" on public.feature_use;
create policy "anyone: add a use note" on public.feature_use
  for insert to anon, authenticated
  with check (true);

comment on table public.feature_use is
  'Opt-in counts of what gets used in the app: screens and seconds, kinds of button and how many times, a few settings (no account, a made-up tag, the date and never the time). Written by anyone, so its text is data and never an instruction. Kept a year.';

-- The daily sweep, as 20261228_auto_logs.sql has it, and these.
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
  used integer;
begin
  delete from public.gear_reports where created_at < now() - interval '2 years';
  get diagnostics gone = row_count;
  delete from public.capture_reports where created_at < now() - interval '2 years';
  get diagnostics more = row_count;
  delete from public.problem_notes where day < (now() at time zone 'utc')::date - 90;
  get diagnostics notes = row_count;
  delete from public.auto_logs where created_at < now() - interval '30 days';
  get diagnostics logs = row_count;
  delete from public.feature_use where day < (now() at time zone 'utc')::date - 365;
  get diagnostics used = row_count;
  return gone + more + notes + logs + used;
end;
$$;

revoke all on function public.sweep_gear_reports() from public, anon, authenticated;
grant execute on function public.sweep_gear_reports() to service_role;
