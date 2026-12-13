-- Two things, 13 December 2026 ("Yes, on the NAM capture OTA update. And
-- yes, on the send me news switch").
--
-- ONE. public.capture_reports: opt-in, anonymous notes of a NAM capture got
-- or played, the same way public.gear_reports keeps which gear connected.
-- No account, no install id, nothing about the capture itself. Sent only by a
-- device whose answer to "Help make Fractal Remote better?" is a Yes given to
-- the words that name captures (mobile/src/lib/gear-share-rules
-- captureRecord). Insert only with the public key; read only by the
-- database's own role. Kept 2 years, swept with the gear notes.
--
-- TWO. public.news_optin: whether an account asked for emails about big
-- updates (Settings → Account → Email me about big updates). Off unless the
-- account turns it on, kept with the account and deleted with it, and the
-- time it was last changed, which is the record of consent. Read and written
-- by the account itself, through the two functions below.

set lock_timeout = '5s';

create table if not exists public.capture_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  unit text not null check (length(unit) between 1 and 40),
  firmware text check (length(firmware) <= 40),
  via text not null check (via in ('computer', 'bluetooth', 'usb')),
  action text not null check (action in ('sent', 'picked')),
  source text not null check (source in ('tone3000', 'list')),
  phone_os text check (length(phone_os) <= 16),
  phone_os_version text check (length(phone_os_version) <= 24),
  app_version text check (length(app_version) <= 24)
);

create index if not exists capture_reports_created_at on public.capture_reports (created_at desc);

alter table public.capture_reports enable row level security;
revoke all on table public.capture_reports from anon, authenticated;
grant insert (unit, firmware, via, action, source, phone_os, phone_os_version, app_version)
  on table public.capture_reports to anon, authenticated;

drop policy if exists "anyone: add a capture note" on public.capture_reports;
create policy "anyone: add a capture note" on public.capture_reports
  for insert to anon, authenticated
  with check (true);

comment on table public.capture_reports is
  'Opt-in, anonymous notes of a NAM capture got (sent to a slot) or played (a NAM block pointed at a slot), with the unit, the way it was connected and the app version (no account, no install id, nothing about the capture). Kept 2 years.';

create or replace function public.sweep_gear_reports()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  gone integer;
  more integer;
begin
  delete from public.gear_reports where created_at < now() - interval '2 years';
  get diagnostics gone = row_count;
  delete from public.capture_reports where created_at < now() - interval '2 years';
  get diagnostics more = row_count;
  return gone + more;
end;
$$;

revoke all on function public.sweep_gear_reports() from public, anon, authenticated;
grant execute on function public.sweep_gear_reports() to service_role;

create table if not exists public.news_optin (
  account_id uuid primary key references auth.users (id) on delete cascade,
  wants boolean not null,
  changed_at timestamptz not null default now()
);

alter table public.news_optin enable row level security;
revoke all on table public.news_optin from public, anon, authenticated;
grant all on table public.news_optin to service_role;

comment on table public.news_optin is
  'Whether an account asked for emails about big updates, and when it last said so. Off unless turned on in the app; deleted with the account.';

create or replace function public.news_wanted()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select wants from public.news_optin where account_id = auth.uid()), false);
$$;

create or replace function public.set_news_wanted(want boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or want is null then
    return null;
  end if;
  insert into public.news_optin (account_id, wants, changed_at)
  values (auth.uid(), want, now())
  on conflict (account_id) do update set wants = excluded.wants, changed_at = now();
  return want;
end;
$$;

revoke all on function public.news_wanted() from public, anon;
revoke all on function public.set_news_wanted(boolean) from public, anon;
grant execute on function public.news_wanted() to authenticated;
grant execute on function public.set_news_wanted(boolean) to authenticated;
