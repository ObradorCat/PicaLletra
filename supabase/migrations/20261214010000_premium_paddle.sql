-- Premium amb Paddle: hora de l'últim avís desat, per no deixar que un avís vell
-- (Paddle no garanteix l'ordre) sobreescrigui un estat més nou.
alter table public.profiles add column if not exists paddle_updated_at timestamptz;

create unique index if not exists profiles_paddle_subscription_id_key
  on public.profiles (paddle_subscription_id)
  where paddle_subscription_id is not null;
