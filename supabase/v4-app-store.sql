-- LifeOS XP · V4.0 App Store. À lancer UNE fois dans Supabase → SQL Editor (après push.sql, billing.sql et codes.sql).
-- Peut être relancé sans risque (tout est « if not exists » / « or replace » / « drop … if exists »).
-- Contenu :
--   1. Notifications : la table lifeos_push accepte aussi les iPhone (APNs)
--   2. Abonnements Apple (RevenueCat) + Premium reconnu quelle que soit la source
--   3. Classement : tables (si pas encore créées) + filtre de pseudos + signaler + bloquer
-- Aucune clé secrète ici. Les secrets (APNs, RevenueCat) vont dans Edge Functions → Secrets.

------------------------------------------------------------------------------------------
-- 1. NOTIFICATIONS iPhone (APNs)
------------------------------------------------------------------------------------------
-- Un iPhone est rangé avec endpoint = 'apns:<jeton>' (le jeton n'est pas une donnée personnelle).
alter table public.lifeos_push drop constraint if exists lifeos_push_endpoint_check;
alter table public.lifeos_push add constraint lifeos_push_endpoint_check
  check ((endpoint like 'https://%' or endpoint like 'apns:%') and char_length(endpoint) < 1000);
alter table public.lifeos_push alter column p256dh drop not null;
alter table public.lifeos_push alter column auth drop not null;
alter table public.lifeos_push add column if not exists platform text not null default 'web';
alter table public.lifeos_push drop constraint if exists lifeos_push_platform_check;
alter table public.lifeos_push add constraint lifeos_push_platform_check check (platform in ('web', 'ios'));
-- Lien avec le compte (si connecté) : la suppression du compte efface aussi ses notifications.
alter table public.lifeos_push add column if not exists user_id uuid references auth.users(id) on delete cascade;

create or replace function public.lifeos_push_subscribe_ios(token_in text, hour int, tz text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(token_in, '') !~ '^[0-9a-fA-F]{32,200}$' then return false; end if;
  insert into public.lifeos_push (endpoint, platform, hour, tz, enabled, user_id)
  values ('apns:' || lower(token_in), 'ios', greatest(0, least(23, hour)), left(coalesce(nullif(tz, ''), 'UTC'), 59), true, auth.uid())
  on conflict (endpoint) do update set hour = excluded.hour, tz = excluded.tz, enabled = true, platform = 'ios',
    user_id = coalesce(excluded.user_id, public.lifeos_push.user_id);
  return true;
end; $$;
revoke execute on function public.lifeos_push_subscribe_ios(text, int, text) from public;
grant execute on function public.lifeos_push_subscribe_ios(text, int, text) to anon, authenticated;

-- Web : on garde la même fonction, mais elle retient aussi le compte connecté.
create or replace function public.lifeos_push_subscribe(sub jsonb, hour int, tz text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(sub->>'endpoint', '') not like 'https://%' then return false; end if;
  insert into public.lifeos_push (endpoint, p256dh, auth, hour, tz, enabled, platform, user_id)
  values (sub->>'endpoint', sub->'keys'->>'p256dh', sub->'keys'->>'auth', greatest(0, least(23, hour)), left(coalesce(nullif(tz, ''), 'UTC'), 59), true, 'web', auth.uid())
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, hour = excluded.hour, tz = excluded.tz, enabled = true,
    user_id = coalesce(excluded.user_id, public.lifeos_push.user_id);
  return true;
end; $$;

-- Le jeton APNs est en minuscules dans la table : on accepte les deux écritures au désabonnement.
create or replace function public.lifeos_push_unsubscribe(endpoint_in text) returns boolean
language sql security definer set search_path = public as $$
  update public.lifeos_push set enabled = false
  where endpoint = endpoint_in or (endpoint_in like 'apns:%' and endpoint = lower(endpoint_in)) returning true;
$$;

------------------------------------------------------------------------------------------
-- 2. ABONNEMENTS APPLE (via RevenueCat) + PREMIUM TOUTES SOURCES
------------------------------------------------------------------------------------------
-- Écrit uniquement par l'Edge Function lifeos-revenuecat (clé service_role côté serveur).
create table if not exists public.lifeos_apple_subs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null,              -- active | trialing | canceled (actif jusqu'à period_end) | expired | billing_issue
  period_end timestamptz,
  product text,
  environment text,                  -- PRODUCTION ou SANDBOX (TestFlight / testeur Apple)
  updated_at timestamptz not null default now()
);
alter table public.lifeos_apple_subs enable row level security;
revoke all on public.lifeos_apple_subs from anon, authenticated;
grant select, insert, update, delete on public.lifeos_apple_subs to service_role;

-- Premium de l'utilisateur connecté : Polar (par e-mail) OU Apple (par compte). Les codes web restent gérés dans l'app.
create or replace function public.lifeos_my_premium() returns jsonb
language sql security definer set search_path = public as $$
  with polar as (
    select 'polar' as source, s.status, s.period_end, s.product,
      (s.status in ('active', 'trialing') and (s.period_end is null or s.period_end > now())) as active
    from public.lifeos_subscriptions s where s.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  ), apple as (
    select 'apple' as source, a.status, a.period_end, a.product,
      (a.status in ('active', 'trialing', 'canceled', 'billing_issue') and a.period_end is not null and a.period_end > now()) as active
    from public.lifeos_apple_subs a where a.user_id = auth.uid()
  ), allx as (select * from polar union all select * from apple)
  select coalesce(
    (select jsonb_build_object('active', x.active, 'status', x.status, 'period_end', x.period_end, 'product', x.product, 'source', x.source)
       from allx x order by x.active desc, x.period_end desc nulls last limit 1),
    jsonb_build_object('active', false));
$$;
revoke execute on function public.lifeos_my_premium() from public, anon;
grant execute on function public.lifeos_my_premium() to authenticated;

------------------------------------------------------------------------------------------
-- 3. CLASSEMENT (tables, filtre de pseudos, signaler, bloquer)
------------------------------------------------------------------------------------------
create table if not exists public.lifeos_profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  pseudo text not null default 'Joueur' check (char_length(pseudo) <= 20),
  code text unique,
  level int not null default 0,
  xp_total bigint not null default 0,
  xp_week bigint not null default 0,
  week_key text,
  sport_rank int not null default 0,
  streak int not null default 0,
  is_public boolean not null default true,
  updated_at timestamptz not null default now()
);
-- Masqué par la modération (après signalements) : n'apparaît plus au classement mondial.
alter table public.lifeos_profiles add column if not exists hidden_by_mod boolean not null default false;

create table if not exists public.lifeos_friends (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id)
);

-- Joueurs bloqués : on ne les voit plus (monde et amis), et l'amitié est retirée.
create table if not exists public.lifeos_blocks (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked_id)
);

-- Signalements (pseudo choquant, triche…). Lus par toi dans Table Editor ; jamais visibles par les joueurs.
create table if not exists public.lifeos_reports (
  id bigint generated always as identity primary key,
  reporter_id uuid references auth.users(id) on delete set null,
  reported_id uuid references auth.users(id) on delete cascade,
  pseudo text,
  reason text not null check (reason in ('pseudo', 'triche', 'autre')),
  created_at timestamptz not null default now(),
  handled boolean not null default false
);

alter table public.lifeos_profiles enable row level security;
alter table public.lifeos_friends enable row level security;
alter table public.lifeos_blocks enable row level security;
alter table public.lifeos_reports enable row level security;
grant select, insert, update on public.lifeos_profiles to authenticated;
grant select, insert, delete on public.lifeos_friends to authenticated;
grant select, insert, delete on public.lifeos_blocks to authenticated;
revoke all on public.lifeos_reports from anon, authenticated;

-- Filtre de mots interdits (insultes, sexe, haine, drogues…), en français et en anglais.
-- On compare une version « nettoyée » du pseudo : minuscules, sans accents, chiffres-lettres (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s), sans espaces ni ponctuation.
-- Pour ajouter un mot : insert into public.lifeos_banned_words(word) values ('motentier');
create table if not exists public.lifeos_banned_words (word text primary key check (word = lower(word)));
alter table public.lifeos_banned_words enable row level security;
revoke all on public.lifeos_banned_words from anon, authenticated;
insert into public.lifeos_banned_words(word) values
  -- Mots de plus de 3 lettres : refusés s'ils apparaissent n'importe où dans le pseudo.
  -- (Volontairement absents car trop de faux positifs : « anal » → analyse, « nique » → unique, « admin » → badminton, « viol » → violon…)
  ('pute'),('putain'),('salope'),('connard'),('connasse'),('encule'),('enculer'),('batard'),('niquer'),('tamere'),('tapette'),('gouine'),
  ('couille'),('chatte'),('teub'),('porno'),('sucemoi'),('branle'),('nichon'),('violer'),('violeur'),('pedophile'),('pedo'),
  ('nazi'),('hitler'),('negre'),('negro'),('bougnoule'),('youpin'),('bicot'),('chinetoque'),('daech'),('terroriste'),('suicide'),
  ('fuck'),('shit'),('bitch'),('cunt'),('pussy'),('whore'),('slut'),('nigger'),('nigga'),('faggot'),('penis'),('vagina'),('boobs'),
  ('cocaine'),('moderateur'),('lifeosxp'),
  -- Mots de 3 lettres ou moins : refusés seulement si c'est TOUT le pseudo.
  ('pd'),('fdp'),('ntm'),('cul'),('sex'),('fag'),('cum'),('kkk')
on conflict do nothing;

create or replace function public.lifeos_clean_word(t text) returns text
language sql immutable as $$
  select regexp_replace(translate(lower(coalesce(t, '')),
    'àâäáãåçéèêëíìîïñóòôöõúùûüýÿ013457@$',
    'aaaaaaceeeeiiiinooooouuuuyyoieastas'), '[^a-z]', '', 'g');
$$;

-- Vrai si le pseudo contient un mot interdit. Les mots très courts (≤ 3 lettres) doivent être le pseudo entier, pour éviter les faux positifs.
create or replace function public.lifeos_pseudo_bad(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.lifeos_banned_words w
    where (char_length(w.word) > 3 and public.lifeos_clean_word(p) like '%' || w.word || '%')
       or (char_length(w.word) <= 3 and public.lifeos_clean_word(p) = w.word)
  );
$$;
revoke execute on function public.lifeos_pseudo_bad(text) from public;
grant execute on function public.lifeos_pseudo_bad(text) to anon, authenticated;

-- Garde-fou côté serveur : un pseudo interdit est remplacé par « Joueur » (l'app prévient avant d'envoyer).
-- (pas « security definer » : on a besoin de savoir si c'est le joueur lui-même qui écrit, via current_user)
create or replace function public.lifeos_profiles_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  new.pseudo := left(btrim(regexp_replace(coalesce(new.pseudo, ''), '[[:cntrl:]]', '', 'g')), 20);
  if new.pseudo = '' or public.lifeos_pseudo_bad(new.pseudo) then new.pseudo := 'Joueur'; end if;
  -- Le joueur ne peut pas annuler la modération ; seules lifeos_report (et toi, dans Table Editor) peuvent changer hidden_by_mod.
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'UPDATE' then new.hidden_by_mod := old.hidden_by_mod; else new.hidden_by_mod := false; end if;
  end if;
  return new;
end; $$;
drop trigger if exists lifeos_profiles_guard on public.lifeos_profiles;
create trigger lifeos_profiles_guard before insert or update on public.lifeos_profiles
  for each row execute function public.lifeos_profiles_guard();

-- Qui je bloque ou qui me bloque : invisible dans les deux sens.
create or replace function public.lifeos_is_blocked(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.lifeos_blocks b
    where (b.user_id = auth.uid() and b.blocked_id = other) or (b.user_id = other and b.blocked_id = auth.uid()));
$$;
revoke execute on function public.lifeos_is_blocked(uuid) from public, anon;
grant execute on function public.lifeos_is_blocked(uuid) to authenticated;

drop policy if exists "profils visibles" on public.lifeos_profiles;
drop policy if exists "profil perso ajout" on public.lifeos_profiles;
drop policy if exists "profil perso modif" on public.lifeos_profiles;
drop policy if exists "amis lecture" on public.lifeos_friends;
drop policy if exists "amis ajout" on public.lifeos_friends;
drop policy if exists "amis retrait" on public.lifeos_friends;
drop policy if exists "blocages perso" on public.lifeos_blocks;
drop policy if exists "blocages ajout" on public.lifeos_blocks;
drop policy if exists "blocages retrait" on public.lifeos_blocks;

create policy "profils visibles" on public.lifeos_profiles for select to authenticated using (
  user_id = (select auth.uid())
  or (not public.lifeos_is_blocked(user_id) and (
       (is_public and not hidden_by_mod)
       or exists (select 1 from public.lifeos_friends f where f.user_id = (select auth.uid()) and f.friend_id = lifeos_profiles.user_id))));
create policy "profil perso ajout" on public.lifeos_profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy "profil perso modif" on public.lifeos_profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "amis lecture" on public.lifeos_friends for select to authenticated using (user_id = (select auth.uid()));
create policy "amis ajout" on public.lifeos_friends for insert to authenticated with check (user_id = (select auth.uid()) and not public.lifeos_is_blocked(friend_id));
create policy "amis retrait" on public.lifeos_friends for delete to authenticated using (user_id = (select auth.uid()));
create policy "blocages perso" on public.lifeos_blocks for select to authenticated using (user_id = (select auth.uid()));
create policy "blocages ajout" on public.lifeos_blocks for insert to authenticated with check (user_id = (select auth.uid()));
create policy "blocages retrait" on public.lifeos_blocks for delete to authenticated using (user_id = (select auth.uid()));

-- Ajouter un ami par son code (refusé si l'un des deux a bloqué l'autre).
create or replace function public.lifeos_add_friend(friend_code text) returns text
language plpgsql security definer set search_path = public as $$
declare fid uuid; fname text;
begin
  select user_id, pseudo into fid, fname from public.lifeos_profiles where upper(code) = upper(trim(friend_code));
  if fid is null or fid = auth.uid() or public.lifeos_is_blocked(fid) then return null; end if;
  insert into public.lifeos_friends(user_id, friend_id) values (auth.uid(), fid) on conflict do nothing;
  insert into public.lifeos_friends(user_id, friend_id) values (fid, auth.uid()) on conflict do nothing;
  return fname;
end; $$;
revoke execute on function public.lifeos_add_friend(text) from public, anon;
grant execute on function public.lifeos_add_friend(text) to authenticated;

-- Bloquer un joueur : il disparaît pour moi, je disparais pour lui, l'amitié est retirée des deux côtés.
create or replace function public.lifeos_block(other uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or other is null or other = auth.uid() then return false; end if;
  insert into public.lifeos_blocks(user_id, blocked_id) values (auth.uid(), other) on conflict do nothing;
  delete from public.lifeos_friends where (user_id = auth.uid() and friend_id = other) or (user_id = other and friend_id = auth.uid());
  return true;
end; $$;
create or replace function public.lifeos_unblock(other uuid) returns boolean
language sql security definer set search_path = public as $$
  delete from public.lifeos_blocks where user_id = auth.uid() and blocked_id = other returning true;
$$;
-- Signaler un joueur. 3 signalements de personnes différentes → caché du classement mondial en attendant ta vérification.
create or replace function public.lifeos_report(other uuid, reason_in text) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int; ps text;
begin
  if auth.uid() is null or other is null or other = auth.uid() then return false; end if;
  if reason_in not in ('pseudo', 'triche', 'autre') then reason_in := 'autre'; end if;
  if exists (select 1 from public.lifeos_reports where reporter_id = auth.uid() and reported_id = other and created_at > now() - interval '1 day') then return true; end if;
  select pseudo into ps from public.lifeos_profiles where user_id = other;
  insert into public.lifeos_reports(reporter_id, reported_id, pseudo, reason) values (auth.uid(), other, ps, reason_in);
  select count(distinct reporter_id) into n from public.lifeos_reports where reported_id = other and not handled;
  if n >= 3 then update public.lifeos_profiles set hidden_by_mod = true where user_id = other; end if;
  return true;
end; $$;
revoke execute on function public.lifeos_block(uuid), public.lifeos_unblock(uuid), public.lifeos_report(uuid, text) from public, anon;
grant execute on function public.lifeos_block(uuid), public.lifeos_unblock(uuid), public.lifeos_report(uuid, text) to authenticated;
