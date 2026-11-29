-- LifeOS XP · notifications du soir (Web Push). À lancer UNE fois dans le SQL Editor.
-- Aucune donnée personnelle : juste l'adresse technique de l'abonnement, l'heure et le fuseau.
create table if not exists public.lifeos_push (
  endpoint text primary key check (endpoint like 'https://%' and char_length(endpoint) < 1000),
  p256dh text not null check (char_length(p256dh) < 200),
  auth text not null check (char_length(auth) < 100),
  hour int not null check (hour between 0 and 23),
  tz text not null default 'UTC' check (char_length(tz) < 60),
  enabled boolean not null default true,
  last_sent date,
  created_at timestamptz not null default now()
);
create table if not exists public.lifeos_push_config (
  id int primary key default 1 check (id = 1),
  public_key text,
  private_key text
);
-- Fermées à tout le monde (pas de policy) : seules les fonctions ci-dessous et le serveur y touchent.
alter table public.lifeos_push enable row level security;
alter table public.lifeos_push_config enable row level security;
revoke all on public.lifeos_push, public.lifeos_push_config from anon, authenticated;

create or replace function public.lifeos_push_public_key() returns text
language sql security definer set search_path = public as $$
  select public_key from public.lifeos_push_config where id = 1;
$$;

create or replace function public.lifeos_push_subscribe(sub jsonb, hour int, tz text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(sub->>'endpoint', '') not like 'https://%' then return false; end if;
  insert into public.lifeos_push (endpoint, p256dh, auth, hour, tz, enabled)
  values (sub->>'endpoint', sub->'keys'->>'p256dh', sub->'keys'->>'auth', greatest(0, least(23, hour)), left(coalesce(nullif(tz, ''), 'UTC'), 59), true)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, hour = excluded.hour, tz = excluded.tz, enabled = true;
  return true;
end; $$;

create or replace function public.lifeos_push_unsubscribe(endpoint_in text) returns boolean
language sql security definer set search_path = public as $$
  update public.lifeos_push set enabled = false where endpoint = endpoint_in returning true;
$$;

revoke execute on function public.lifeos_push_public_key(), public.lifeos_push_subscribe(jsonb, int, text), public.lifeos_push_unsubscribe(text) from public;
grant execute on function public.lifeos_push_public_key(), public.lifeos_push_subscribe(jsonb, int, text), public.lifeos_push_unsubscribe(text) to anon, authenticated;

-- Ajout du 29/11/2026 · rappel de fin d'essai Premium (jour 5). Peut être relancé sans risque.
alter table public.lifeos_push add column if not exists trial_start date;

create or replace function public.lifeos_push_trial(endpoint_in text, start_in date) returns boolean
language sql security definer set search_path = public as $$
  update public.lifeos_push set trial_start = start_in
  where endpoint = endpoint_in and start_in between current_date - 8 and current_date + 1
  returning true;
$$;

revoke execute on function public.lifeos_push_trial(text, date) from public;
grant execute on function public.lifeos_push_trial(text, date) to anon, authenticated;
