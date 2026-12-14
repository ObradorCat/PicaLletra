-- Comptes d'usuari i minuts de transcripció de Picalletra.
-- Els usuaris els gestiona Supabase Auth (auth.users). Aquí només guardem
-- el pla de cada persona i quants segons ha transcrit cada mes.

-- Pla de cada persona ('free' o 'premium'). Es crea sol quan algú es registra.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  -- Si no és null, substitueix els minuts del pla (p. ex. per a proves o casos especials).
  minutes_limit integer check (minutes_limit is null or minutes_limit >= 0),
  -- Dades de la subscripció a Paddle (les omple el webhook de pagaments).
  paddle_customer_id text,
  paddle_subscription_id text,
  subscription_status text,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

-- Segons transcrits per persona i mes (el mes és el primer dia, hora de Barcelona).
create table if not exists public.usage_months (
  user_id uuid not null references auth.users (id) on delete cascade,
  month date not null,
  seconds_used numeric(10, 2) not null default 0 check (seconds_used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

alter table public.profiles enable row level security;
alter table public.usage_months enable row level security;

-- Cadascú pot llegir només les seves files. Ningú hi pot escriure des del navegador:
-- només el servidor (amb la clau secreta) suma minuts o canvia el pla.
drop policy if exists "profiles: llegir el meu" on public.profiles;
create policy "profiles: llegir el meu" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "usage: llegir el meu" on public.usage_months;
create policy "usage: llegir el meu" on public.usage_months
  for select to authenticated using ((select auth.uid()) = user_id);

-- Perfil automàtic en registrar-se.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Mes actual (primer dia), en hora de Barcelona.
create or replace function public.current_usage_month()
returns date
language sql
stable
set search_path = ''
as $$
  select date_trunc('month', now() at time zone 'Europe/Madrid')::date;
$$;

-- Reserva segons de manera atòmica: suma p_seconds al mes actual només si
-- no es passa de p_limit_seconds. Retorna el total nou, o null si no hi cap.
-- Amb p_seconds negatiu, retorna segons (per quan la transcripció falla).
create or replace function public.reserve_seconds(
  p_user uuid,
  p_seconds numeric,
  p_limit_seconds numeric
)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_month date := public.current_usage_month();
  v_total numeric;
begin
  if p_seconds < 0 then
    update public.usage_months
      set seconds_used = greatest(0, seconds_used + p_seconds), updated_at = now()
      where user_id = p_user and month = v_month
      returning seconds_used into v_total;
    return coalesce(v_total, 0);
  end if;

  if p_seconds > p_limit_seconds then
    return null;
  end if;

  insert into public.usage_months as u (user_id, month, seconds_used)
    values (p_user, v_month, p_seconds)
    on conflict (user_id, month) do update
      set seconds_used = u.seconds_used + excluded.seconds_used, updated_at = now()
      where u.seconds_used + excluded.seconds_used <= p_limit_seconds
    returning u.seconds_used into v_total;

  return v_total; -- null si no hi cabia
end;
$$;

-- Només el servidor pot reservar minuts.
revoke execute on function public.reserve_seconds(uuid, numeric, numeric) from public, anon, authenticated;
grant execute on function public.reserve_seconds(uuid, numeric, numeric) to service_role;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
