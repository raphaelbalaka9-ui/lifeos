-- LifeOS XP · codes « J'ai un code » (Premium offert ou réduction). À lancer UNE fois dans le SQL Editor.
create table if not exists public.lifeos_codes (
  code text primary key check (code = upper(code) and char_length(code) between 3 and 40),
  kind text not null check (kind in ('premium_days', 'discount_pct')),
  value int not null check (value > 0 and value <= 3650),
  max_uses int check (max_uses is null or max_uses > 0),
  uses int not null default 0,
  expires_at date,
  note text,
  created_at timestamptz not null default now()
);
create table if not exists public.lifeos_code_uses (
  code text not null references public.lifeos_codes(code) on delete cascade,
  device text not null check (char_length(device) between 8 and 80),
  at timestamptz not null default now(),
  primary key (code, device)
);
alter table public.lifeos_codes enable row level security;
alter table public.lifeos_code_uses enable row level security;
revoke all on public.lifeos_codes, public.lifeos_code_uses from anon, authenticated;
grant select, insert, update, delete on public.lifeos_codes, public.lifeos_code_uses to service_role;

create or replace function public.lifeos_redeem_code(code_in text, device_in text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c text := upper(trim(coalesce(code_in, ''))); r public.lifeos_codes%rowtype;
begin
  if char_length(coalesce(device_in, '')) not between 8 and 80 then return jsonb_build_object('ok', false, 'error', 'Appareil non reconnu.'); end if;
  select * into r from public.lifeos_codes where code = c for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'Ce code n''existe pas.'); end if;
  if r.expires_at is not null and r.expires_at < current_date then return jsonb_build_object('ok', false, 'error', 'Ce code a expiré.'); end if;
  if exists (select 1 from public.lifeos_code_uses where code = c and device = device_in) then return jsonb_build_object('ok', false, 'error', 'Tu as déjà utilisé ce code.'); end if;
  if r.max_uses is not null and r.uses >= r.max_uses then return jsonb_build_object('ok', false, 'error', 'Ce code a déjà été utilisé le nombre maximum de fois.'); end if;
  insert into public.lifeos_code_uses (code, device) values (c, device_in);
  update public.lifeos_codes set uses = uses + 1 where code = c;
  return jsonb_build_object('ok', true, 'code', c, 'kind', r.kind, 'value', r.value);
end; $$;
revoke execute on function public.lifeos_redeem_code(text, text) from public;
grant execute on function public.lifeos_redeem_code(text, text) to anon, authenticated;

-- Exemples (modifie ou supprime avant de lancer) :
insert into public.lifeos_codes (code, kind, value, max_uses, note) values
  ('POTES30', 'premium_days', 30, 50, '1 mois de Premium offert pour mes potes'),
  ('BIENVENUE365', 'premium_days', 365, 5, '1 an de Premium offert (influenceurs, partenaires)'),
  ('LANCEMENT50', 'discount_pct', 50, 100, '-50 % sur le Premium au lancement')
on conflict (code) do nothing;
