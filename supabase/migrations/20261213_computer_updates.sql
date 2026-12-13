-- How each computer app's own update is going, told by the computer itself
-- (desktop/lib/updateReport.mjs), so a Raspberry Pi stuck on an old version
-- can be seen without a phone connected to it. "It seems like some of the
-- Raspberry Pis are still having trouble auto-updating. Is there a way you
-- can check logs to see what's going on?" then "Yes build that" (Justin, 13
-- December 2026).
--
-- One row a computer, keyed by a random number it made for itself. No
-- account, no name, no address: the app's version, the kind of computer,
-- the board's name on a Pi, whether it takes its own updates, whether it is
-- signed in to the developer's own account, and the update note it gives the
-- phones. Written only through note_computer_update with the public key;
-- read only by the database's own role. A row not heard from for 90 days is
-- swept.

set lock_timeout = '5s';

create table if not exists public.computer_updates (
  computer uuid primary key,
  first_seen timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  app_version text check (length(app_version) <= 24),
  os text check (length(os) <= 60),
  model text check (length(model) <= 80),
  self_updating boolean not null default false,
  owner boolean not null default false,
  kind text check (length(kind) <= 16),
  waiting text check (length(waiting) <= 24),
  why text check (length(why) <= 16),
  sign text check (length(sign) <= 16),
  mins integer check (mins between 0 and 100000),
  asked text check (length(asked) <= 16)
);

alter table public.computer_updates enable row level security;
revoke all on table public.computer_updates from public, anon, authenticated;
grant all on table public.computer_updates to service_role;

comment on table public.computer_updates is
  'How each computer app''s update is going, one row a computer by a random id it made itself (no account, no name). Swept 90 days after it was last heard from.';

create or replace function public.note_computer_update(note jsonb)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  id uuid;
begin
  begin
    id := (note ->> 'computer')::uuid;
  exception when others then
    return false;
  end;
  if id is null then
    return false;
  end if;
  insert into public.computer_updates as c (computer, seen_at, app_version, os, model, self_updating, owner, kind, waiting, why, sign, mins, asked)
  values (
    id,
    now(),
    left(note ->> 'app_version', 24),
    left(note ->> 'os', 60),
    left(note ->> 'model', 80),
    coalesce((note ->> 'self_updating')::boolean, false),
    coalesce((note ->> 'owner')::boolean, false),
    left(note ->> 'kind', 16),
    left(note ->> 'waiting', 24),
    left(note ->> 'why', 16),
    left(note ->> 'sign', 16),
    case when note ->> 'mins' is null then null else least(greatest((note ->> 'mins')::integer, 0), 100000) end,
    left(note ->> 'asked', 16)
  )
  on conflict (computer) do update set
    seen_at = now(),
    app_version = excluded.app_version,
    os = excluded.os,
    model = excluded.model,
    self_updating = excluded.self_updating,
    owner = excluded.owner,
    kind = excluded.kind,
    waiting = excluded.waiting,
    why = excluded.why,
    sign = excluded.sign,
    mins = excluded.mins,
    asked = excluded.asked;
  return true;
exception when others then
  return false;
end;
$$;

revoke all on function public.note_computer_update(jsonb) from public;
grant execute on function public.note_computer_update(jsonb) to anon, authenticated;

create or replace function public.sweep_computer_updates()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  gone integer;
begin
  delete from public.computer_updates where seen_at < now() - interval '90 days';
  get diagnostics gone = row_count;
  return gone;
end;
$$;

revoke all on function public.sweep_computer_updates() from public, anon, authenticated;
grant execute on function public.sweep_computer_updates() to service_role;

select cron.schedule('computer-updates-sweep', '37 4 * * *', $$select public.sweep_computer_updates()$$);
