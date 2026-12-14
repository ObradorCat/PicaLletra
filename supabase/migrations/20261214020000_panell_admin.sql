-- Panell d'administració: estadístiques, gestió d'usuaris i influencers.
-- Tot això només ho llegeix i escriu el servidor amb la clau secreta (service_role):
-- les taules noves tenen RLS activat i cap política, així el navegador no hi arriba.

-- Influencers: cadascú té un codi (enllaç picalletra.cat/r/<codi>).
-- No cobren diners: per cada persona que porten i es fa Premium, guanyen mesos de Premium gratis.
create table if not exists public.affiliates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  -- Codi en minúscules, només lletres i números (Paddle no accepta guions als codis de descompte).
  -- Serveix per a l'enllaç i, en majúscules, com a codi de descompte a Paddle.
  code text not null unique check (code ~ '^[a-z0-9]{2,32}$'),
  contact text,
  -- Compte de Picalletra de l'influencer, on se li sumen els mesos de Premium.
  user_id uuid unique references auth.users (id) on delete set null,
  -- Mesos de Premium gratis per cada persona que porta i paga el Premium per primer cop.
  reward_months integer not null default 1 check (reward_months between 0 and 24),
  -- Codi de descompte de Paddle per als seus seguidors (dsc_...), si en té.
  paddle_discount_id text unique,
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

-- Camps nous al perfil.
alter table public.profiles
  add column if not exists blocked boolean not null default false,
  add column if not exists blocked_reason text,
  -- Premium regalat fins a aquesta data (no depèn de Paddle).
  add column if not exists premium_until timestamptz,
  add column if not exists admin_note text,
  add column if not exists referred_by uuid references public.affiliates (id) on delete set null,
  add column if not exists referred_at timestamptz;

create index if not exists profiles_referred_by_idx on public.profiles (referred_by) where referred_by is not null;
create index if not exists profiles_created_at_idx on public.profiles (created_at);

-- Cada tros d'àudio transcrit (per comptar ús). job_id agrupa els trossos d'un mateix vídeo.
create table if not exists public.transcriptions (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  job_id uuid,
  seconds numeric(10, 2) not null default 0,
  ok boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists transcriptions_created_at_idx on public.transcriptions (created_at);
create index if not exists transcriptions_user_idx on public.transcriptions (user_id, created_at);

-- Pagaments rebuts de Paddle (avís transaction.completed).
create table if not exists public.payments (
  id text primary key, -- id de la transacció a Paddle (txn_...)
  user_id uuid references auth.users (id) on delete set null,
  subscription_id text,
  discount_id text,
  affiliate_id uuid references public.affiliates (id) on delete set null,
  currency text not null,
  -- Imports en cèntims: total pagat (amb IVA) i base sense IVA.
  total_cents integer not null,
  net_cents integer not null,
  -- Primer pagament d'aquesta subscripció (és quan l'influencer guanya el premi).
  first_payment boolean not null default false,
  billed_at timestamptz not null default now()
);
create index if not exists payments_billed_at_idx on public.payments (billed_at);
create index if not exists payments_affiliate_idx on public.payments (affiliate_id) where affiliate_id is not null;

alter table public.affiliates enable row level security;
alter table public.transcriptions enable row level security;
alter table public.payments enable row level security;

-- Llista d'usuaris per al panell, amb correu, pla, minuts del mes i influencer.
create or replace function public.admin_users(p_search text default null, p_limit integer default 50, p_offset integer default 0)
returns table (
  id uuid,
  email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  plan text,
  premium_until timestamptz,
  subscription_status text,
  minutes_limit integer,
  blocked boolean,
  blocked_reason text,
  admin_note text,
  seconds_this_month numeric,
  affiliate_code text,
  total_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    u.email::text,
    p.created_at,
    u.last_sign_in_at,
    p.plan,
    p.premium_until,
    p.subscription_status,
    p.minutes_limit,
    p.blocked,
    p.blocked_reason,
    p.admin_note,
    coalesce(m.seconds_used, 0),
    a.code,
    count(*) over ()
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.usage_months m on m.user_id = p.id and m.month = public.current_usage_month()
  left join public.affiliates a on a.id = p.referred_by
  where p_search is null or p_search = '' or u.email ilike '%' || p_search || '%' or p.id::text = p_search
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
$$;

-- Xifres generals per al panell.
create or replace function public.admin_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with month as (select public.current_usage_month() as m),
  days as (
    select generate_series(
      (now() at time zone 'Europe/Madrid')::date - 29,
      (now() at time zone 'Europe/Madrid')::date,
      interval '1 day'
    )::date as d
  )
  select jsonb_build_object(
    'users_total', (select count(*) from public.profiles),
    'users_this_month', (select count(*) from public.profiles, month
      where (created_at at time zone 'Europe/Madrid')::date >= month.m),
    'users_active_this_month', (select count(*) from public.usage_months, month
      where usage_months.month = month.m and seconds_used > 0),
    'premium_paying', (select count(*) from public.profiles
      where plan = 'premium' and paddle_subscription_id is not null),
    'premium_gifted', (select count(*) from public.profiles
      where premium_until > now() and not (plan = 'premium' and paddle_subscription_id is not null)),
    'blocked', (select count(*) from public.profiles where blocked),
    'seconds_this_month', (select coalesce(sum(seconds_used), 0) from public.usage_months, month
      where usage_months.month = month.m),
    'videos_this_month', (select count(distinct coalesce(job_id::text, id::text)) from public.transcriptions, month
      where ok and (created_at at time zone 'Europe/Madrid')::date >= month.m),
    'failed_this_month', (select count(*) from public.transcriptions, month
      where not ok and (created_at at time zone 'Europe/Madrid')::date >= month.m),
    'revenue_this_month', (select coalesce(jsonb_object_agg(currency, cents), '{}'::jsonb) from (
      select currency, sum(total_cents) as cents from public.payments, month
      where (billed_at at time zone 'Europe/Madrid')::date >= month.m group by currency) r),
    'daily', (select jsonb_agg(jsonb_build_object(
        'day', days.d,
        'signups', (select count(*) from public.profiles
          where (created_at at time zone 'Europe/Madrid')::date = days.d),
        'videos', (select count(distinct coalesce(job_id::text, id::text)) from public.transcriptions
          where ok and (created_at at time zone 'Europe/Madrid')::date = days.d),
        'seconds', (select coalesce(sum(seconds), 0) from public.transcriptions
          where ok and (created_at at time zone 'Europe/Madrid')::date = days.d)
      ) order by days.d) from days),
    'monthly_seconds', (select coalesce(jsonb_agg(jsonb_build_object('month', month, 'seconds', s) order by month), '[]'::jsonb)
      from (select month, sum(seconds_used) as s from public.usage_months
        group by month order by month desc limit 6) x)
  );
$$;

-- Resum per influencer: registres, Premium, primers pagaments i diners que han portat.
create or replace function public.admin_affiliate_stats()
returns table (
  affiliate_id uuid,
  signups bigint,
  premium_now bigint,
  first_payments bigint,
  revenue_cents bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    a.id,
    (select count(*) from public.profiles p where p.referred_by = a.id),
    (select count(*) from public.profiles p where p.referred_by = a.id and p.plan = 'premium'),
    (select count(*) from public.payments pay where pay.affiliate_id = a.id and pay.first_payment),
    (select coalesce(sum(pay.total_cents), 0) from public.payments pay where pay.affiliate_id = a.id)::bigint
  from public.affiliates a;
$$;

-- Suma mesos de Premium regalat a una persona (a partir d'ara o del que ja tenia).
create or replace function public.add_premium_months(p_user uuid, p_months integer)
returns timestamptz
language sql
security definer
set search_path = ''
as $$
  update public.profiles
    set premium_until = greatest(coalesce(premium_until, now()), now()) + make_interval(months => p_months)
    where id = p_user
    returning premium_until;
$$;

revoke execute on function public.admin_users(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.admin_stats() from public, anon, authenticated;
revoke execute on function public.admin_affiliate_stats() from public, anon, authenticated;
grant execute on function public.admin_users(text, integer, integer) to service_role;
grant execute on function public.admin_stats() to service_role;
grant execute on function public.admin_affiliate_stats() to service_role;
revoke execute on function public.add_premium_months(uuid, integer) from public, anon, authenticated;
grant execute on function public.add_premium_months(uuid, integer) to service_role;
