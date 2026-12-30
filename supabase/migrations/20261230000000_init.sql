-- Tawazun base schema + RLS. Review against your existing project before applying (test on a staging project first).

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  sex text check (sex in ('male','female')),
  age int check (age between 18 and 100),
  weight_kg numeric check (weight_kg between 30 and 300),
  height_cm numeric check (height_cm between 120 and 230),
  activity_level numeric check (activity_level between 1.2 and 1.9),
  goal_type int,
  updated_at timestamptz not null default now()
);

create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null default current_date,
  name text not null check (char_length(name) between 1 and 80),
  category text not null,
  calories int not null check (calories between 0 and 10000),
  protein numeric not null default 0 check (protein >= 0),
  carbs numeric not null default 0 check (carbs >= 0),
  fat numeric not null default 0 check (fat >= 0),
  created_at timestamptz not null default now()
);
create index if not exists meals_user_date on public.meals (user_id, log_date);

create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null default current_date,
  name text not null,
  duration_min int not null check (duration_min between 1 and 600),
  calories int not null check (calories >= 0),
  created_at timestamptz not null default now()
);
create index if not exists workouts_user_date on public.workouts (user_id, log_date);

create table if not exists public.daily_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null default current_date,
  steps int not null default 0 check (steps between 0 and 100000),
  water_cups int not null default 0 check (water_cups between 0 and 30),
  primary key (user_id, log_date)
);

-- Written only by Edge Functions (service_role).
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  product_id text,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  free boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_scans_user_time on public.ai_scans (user_id, created_at);

alter table public.profiles enable row level security;
alter table public.meals enable row level security;
alter table public.workouts enable row level security;
alter table public.daily_logs enable row level security;
alter table public.subscriptions enable row level security;
alter table public.ai_scans enable row level security;

drop policy if exists own_profile on public.profiles;
create policy own_profile on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
drop policy if exists own_meals on public.meals;
create policy own_meals on public.meals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists own_workouts on public.workouts;
create policy own_workouts on public.workouts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists own_daily on public.daily_logs;
create policy own_daily on public.daily_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists read_own_subscription on public.subscriptions;
create policy read_own_subscription on public.subscriptions for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists read_own_scans on public.ai_scans;
create policy read_own_scans on public.ai_scans for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.profiles, public.meals, public.workouts, public.daily_logs, public.subscriptions, public.ai_scans from anon, authenticated;
grant select, insert, update, delete on public.profiles, public.meals, public.workouts, public.daily_logs to authenticated;
grant select on public.subscriptions, public.ai_scans to authenticated;
grant all on public.profiles, public.meals, public.workouts, public.daily_logs, public.subscriptions, public.ai_scans to service_role;

-- Limits live here: 3 free analyses per account, 20 per 24h for subscribers.
create or replace function public.get_my_ai_status()
returns table (subscribed boolean, free_left int)
language sql stable security definer set search_path = '' as $$
  select
    exists (select 1 from public.subscriptions s where s.user_id = auth.uid() and s.expires_at > now()),
    greatest(0, 3 - (select count(*) from public.ai_scans a where a.user_id = auth.uid() and a.free))::int
  where auth.uid() is not null;
$$;

create or replace function public.consume_ai_scan(p_user uuid)
returns table (scan_id uuid, reason text)
language plpgsql security definer set search_path = '' as $$
declare v_sub boolean; v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0)); -- no parallel bypass
  select exists (select 1 from public.subscriptions s where s.user_id = p_user and s.expires_at > now()) into v_sub;
  if v_sub then
    if (select count(*) from public.ai_scans a where a.user_id = p_user and a.created_at > now() - interval '24 hours') >= 20 then
      return query select null::uuid, 'daily_limit'::text; return;
    end if;
  elsif (select count(*) from public.ai_scans a where a.user_id = p_user and a.free) >= 3 then
    return query select null::uuid, 'paywall'::text; return;
  end if;
  insert into public.ai_scans (user_id, free) values (p_user, not v_sub) returning id into v_id;
  return query select v_id, 'ok'::text;
end $$;

revoke all on function public.get_my_ai_status() from public, anon;
grant execute on function public.get_my_ai_status() to authenticated;
revoke all on function public.consume_ai_scan(uuid) from public, anon, authenticated;
grant execute on function public.consume_ai_scan(uuid) to service_role;
