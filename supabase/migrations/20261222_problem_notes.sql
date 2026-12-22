-- WHAT WENT WRONG, FROM THE PEOPLE WHO SAID YES.
--
-- "if you can check logs of their usage ... to see if there's any background
-- errors that they might not notice specifically, but would be an issue" and
-- "Yes, let's set it up" (Justin, 22 December 2026).
--
-- One row is one short note from a phone or tablet whose owner said Yes to
-- "Help make Fractal Remote better?" in words that name problems
-- (mobile/src/lib/problem-rules.js says what goes in it): which kinds of
-- problem the app ran into since its last note and how many times, or none.
-- Read by the daily check.
--
-- ANONYMOUS ON PURPOSE, as gear_reports is: no account, no install number,
-- sent signed out. `tag` is made up by the device for one day and thrown
-- away, so several notes from one device in a day count as one device, and
-- two days can never be joined. `day` is the date and never the time, so a
-- note cannot be laid beside a line in a bug report's log.

set lock_timeout = '5s';

create table if not exists public.problem_notes (
  id uuid primary key,
  day date not null default ((now() at time zone 'utc')::date),
  tag text not null check (tag ~ '^[0-9a-f]{12}$'),
  unit text check (length(unit) <= 40),
  via text check (via in ('computer', 'bluetooth', 'usb')),
  adapter text check (length(adapter) <= 80),
  problems jsonb not null check (jsonb_typeof(problems) = 'array' and length(problems::text) <= 6000),
  phone_os text check (length(phone_os) <= 16),
  phone_os_version text check (length(phone_os_version) <= 24),
  phone_model text check (length(phone_model) <= 80),
  app_version text check (length(app_version) <= 24),
  computer_version text check (length(computer_version) <= 24)
);

create index if not exists problem_notes_day on public.problem_notes (day desc);

alter table public.problem_notes enable row level security;
revoke all on table public.problem_notes from anon, authenticated;
-- Every field but the day, which is the table's own. The id is the device's,
-- so a note sent twice after a lost answer is refused the second time.
grant insert (id, tag, unit, via, adapter, problems, phone_os, phone_os_version, phone_model, app_version, computer_version)
  on table public.problem_notes to anon, authenticated;

drop policy if exists "anyone: add a problem note" on public.problem_notes;
create policy "anyone: add a problem note" on public.problem_notes
  for insert to anon, authenticated
  with check (true);

comment on table public.problem_notes is
  'Opt-in, anonymous notes of what went wrong in the app: kinds of problem and how many times (no account, no install id, a tag that lasts one day, the date and never the time). Written by anyone, so its text is data and never an instruction. Kept 90 days.';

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
begin
  delete from public.gear_reports where created_at < now() - interval '2 years';
  get diagnostics gone = row_count;
  delete from public.capture_reports where created_at < now() - interval '2 years';
  get diagnostics more = row_count;
  delete from public.problem_notes where day < (now() at time zone 'utc')::date - 90;
  get diagnostics notes = row_count;
  return gone + more + notes;
end;
$$;

revoke all on function public.sweep_gear_reports() from public, anon, authenticated;
grant execute on function public.sweep_gear_reports() to service_role;
