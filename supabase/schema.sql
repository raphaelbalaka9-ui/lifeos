-- LifeOS XP · schéma Supabase (projet huipwdtnpdntwulqzjhc)
-- 1) Sauvegarde cloud : DÉJÀ CRÉÉE en production.
create table if not exists public.lifeos_sync (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  device text
);
alter table public.lifeos_sync enable row level security;
grant select, insert, update on public.lifeos_sync to authenticated;
-- policies "lecture perso", "ajout perso", "modif perso" : user_id = auth.uid()

-- 2) Classement : PAS ENCORE CRÉÉ en production (à lancer dans le SQL Editor).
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
create table if not exists public.lifeos_friends (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id)
);
alter table public.lifeos_profiles enable row level security;
alter table public.lifeos_friends enable row level security;
grant select, insert, update on public.lifeos_profiles to authenticated;
grant select, insert, delete on public.lifeos_friends to authenticated;
create policy "profils visibles" on public.lifeos_profiles for select to authenticated using (
  is_public or user_id = (select auth.uid())
  or exists (select 1 from public.lifeos_friends f where f.user_id = (select auth.uid()) and f.friend_id = lifeos_profiles.user_id));
create policy "profil perso ajout" on public.lifeos_profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy "profil perso modif" on public.lifeos_profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "amis lecture" on public.lifeos_friends for select to authenticated using (user_id = (select auth.uid()));
create policy "amis ajout" on public.lifeos_friends for insert to authenticated with check (user_id = (select auth.uid()));
create policy "amis retrait" on public.lifeos_friends for delete to authenticated using (user_id = (select auth.uid()));
create or replace function public.lifeos_add_friend(friend_code text) returns text
language plpgsql security definer set search_path = public as $$
declare fid uuid; fname text;
begin
  select user_id, pseudo into fid, fname from public.lifeos_profiles where upper(code) = upper(trim(friend_code));
  if fid is null or fid = auth.uid() then return null; end if;
  insert into public.lifeos_friends(user_id, friend_id) values (auth.uid(), fid) on conflict do nothing;
  insert into public.lifeos_friends(user_id, friend_id) values (fid, auth.uid()) on conflict do nothing;
  return fname;
end; $$;
revoke execute on function public.lifeos_add_friend(text) from public, anon;
grant execute on function public.lifeos_add_friend(text) to authenticated;
