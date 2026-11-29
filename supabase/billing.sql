-- LifeOS XP · abonnements Premium payés via Polar. À lancer UNE fois dans le SQL Editor.
create table if not exists public.lifeos_subscriptions (
  email text primary key check (email = lower(email)),
  status text not null,
  period_end timestamptz,
  sub_id text,
  product text,
  updated_at timestamptz not null default now()
);
alter table public.lifeos_subscriptions enable row level security;
revoke all on public.lifeos_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.lifeos_subscriptions to service_role;

-- Statut Premium de l'utilisateur connecté (son e-mail de compte LifeOS = e-mail utilisé pour payer)
create or replace function public.lifeos_my_premium() returns jsonb
language sql security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('active', s.status in ('active', 'trialing') and (s.period_end is null or s.period_end > now()), 'status', s.status, 'period_end', s.period_end, 'product', s.product)
    from public.lifeos_subscriptions s where s.email = lower(coalesce(auth.jwt() ->> 'email', ''))), jsonb_build_object('active', false));
$$;
revoke execute on function public.lifeos_my_premium() from public, anon;
grant execute on function public.lifeos_my_premium() to authenticated;
