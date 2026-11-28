-- Loadline initial schema.
-- Privacy model:
--   * Every personal row (check-ins, focus blocks, scores) is readable only by its owner.
--   * Managers never read personal rows. They call team_trends(), which returns weekly
--     averages only for weeks with at least min_report_size contributors.
--   * A worker's own alert level is visible to their manager only if the worker opts in
--     (profiles.share_alerts_with_manager, off by default).
--   * Google refresh tokens live in a table with RLS on and no policies, so only the
--     server (service role) can read them.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text not null default 'UTC',
  work_start time not null default '09:00',
  work_end time not null default '17:30',
  focus_block_minutes int not null default 90 check (focus_block_minutes between 25 and 240),
  focus_blocks_per_day int not null default 2 check (focus_blocks_per_day between 0 and 4),
  manager_email text,
  share_alerts_with_manager boolean not null default false,
  overload_score int check (overload_score between 0 and 100),
  overload_level text check (overload_level in ('ok', 'watch', 'overloaded')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "own profile: read" on public.profiles for select using (id = auth.uid());
create policy "own profile: update" on public.profiles for update using (id = auth.uid());

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- google tokens (server only)
create table public.google_tokens (
  user_id uuid primary key references auth.users(id) on delete cascade,
  refresh_token text not null,
  updated_at timestamptz not null default now()
);
alter table public.google_tokens enable row level security;
-- No policies on purpose: only the service role can read or write.

-- ---------------------------------------------------------------- check-ins
create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  mood smallint not null check (mood between 1 and 5),
  energy smallint not null check (energy between 1 and 5),
  sleep_hours numeric(3, 1) not null check (sleep_hours between 0 and 16),
  workload smallint not null check (workload between 1 and 5),
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, day)
);
alter table public.checkins enable row level security;
create policy "own checkins" on public.checkins for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------- focus blocks and breaks
create table public.focus_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'focus' check (kind in ('focus', 'break')),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  google_event_id text,
  status text not null default 'scheduled' check (status in ('scheduled', 'kept', 'skipped')),
  skipped_at timestamptz,
  created_at timestamptz not null default now()
);
create index focus_blocks_user_time on public.focus_blocks (user_id, starts_at);
alter table public.focus_blocks enable row level security;
create policy "own blocks: read" on public.focus_blocks for select using (user_id = auth.uid());
create policy "own blocks: update" on public.focus_blocks for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Inserts come from the planner, which runs with the service role.

-- ---------------------------------------------------------------- manager messages the worker chose to send
create table public.manager_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  skips_at_send int not null,
  created_at timestamptz not null default now()
);
alter table public.manager_messages enable row level security;
create policy "own manager messages" on public.manager_messages for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------- teams
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique default encode(gen_random_bytes(6), 'hex'),
  min_report_size int not null default 5 check (min_report_size >= 3),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.team_members (
  user_id uuid primary key references auth.users(id) on delete cascade, -- one team per person for the MVP
  team_id uuid not null references public.teams(id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'manager')),
  joined_at timestamptz not null default now()
);

alter table public.teams enable row level security;
alter table public.team_members enable row level security;
create policy "own membership" on public.team_members for select using (user_id = auth.uid());
-- Teams are read through team_summary(); no direct policies.

create function public.create_team(p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from team_members where user_id = auth.uid()) then
    raise exception 'You are already in a team. Leave it first.';
  end if;
  insert into teams (name, created_by) values (p_name, auth.uid()) returning id into t;
  insert into team_members (user_id, team_id, role) values (auth.uid(), t, 'manager');
  return t;
end $$;

create function public.join_team(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into t from teams where invite_code = lower(trim(p_code));
  if t is null then raise exception 'That invite code does not match a team.'; end if;
  insert into team_members (user_id, team_id, role) values (auth.uid(), t, 'member')
    on conflict (user_id) do update set team_id = excluded.team_id, role = 'member', joined_at = now();
  return t;
end $$;

create function public.leave_team() returns void
language sql security definer set search_path = public as $$
  delete from team_members where user_id = auth.uid();
$$;

-- Name, size and the caller's role. The invite code is only returned to managers.
create function public.team_summary()
returns table (team_id uuid, name text, role text, member_count int, min_report_size int, invite_code text)
language sql stable security definer set search_path = public as $$
  select t.id, t.name, me.role,
         (select count(*)::int from team_members m where m.team_id = t.id),
         t.min_report_size,
         case when me.role = 'manager' then t.invite_code end
  from team_members me join teams t on t.id = me.team_id
  where me.user_id = auth.uid();
$$;

-- Anonymous weekly trends for the caller's team. Managers only.
-- Weeks with fewer than min_report_size contributors are left out entirely.
create function public.team_trends(p_weeks int default 8)
returns table (
  week date, contributors int,
  avg_mood numeric, avg_energy numeric, avg_sleep numeric, avg_workload numeric,
  focus_kept int, focus_skipped int
)
language sql stable security definer set search_path = public as $$
  with me as (
    select team_id from team_members where user_id = auth.uid() and role = 'manager'
  ),
  team as (
    select m.user_id, t.min_report_size
    from team_members m join teams t on t.id = m.team_id
    where m.team_id = (select team_id from me)
  ),
  c as (
    select date_trunc('week', c.day)::date as week, c.user_id, c.mood, c.energy, c.sleep_hours, c.workload
    from checkins c join team on team.user_id = c.user_id
    where c.day >= (current_date - (p_weeks * 7))
  ),
  b as (
    select date_trunc('week', f.starts_at)::date as week,
           count(*) filter (where f.status = 'kept')::int as kept,
           count(*) filter (where f.status = 'skipped')::int as skipped
    from focus_blocks f join team on team.user_id = f.user_id
    where f.kind = 'focus' and f.starts_at >= (current_date - (p_weeks * 7))
    group by 1
  )
  select c.week,
         count(distinct c.user_id)::int,
         round(avg(c.mood), 2), round(avg(c.energy), 2),
         round(avg(c.sleep_hours), 1), round(avg(c.workload), 2),
         coalesce(max(b.kept), 0), coalesce(max(b.skipped), 0)
  from c left join b on b.week = c.week
  group by c.week
  having count(distinct c.user_id) >= (select min(min_report_size) from team)
  order by c.week;
$$;

-- Alert levels of team members who chose to share them. Managers only.
create function public.team_shared_alerts()
returns table (display_name text, overload_level text, overload_score int)
language sql stable security definer set search_path = public as $$
  select p.display_name, p.overload_level, p.overload_score
  from team_members m
  join profiles p on p.id = m.user_id
  where m.team_id = (select team_id from team_members where user_id = auth.uid() and role = 'manager')
    and p.share_alerts_with_manager
    and m.user_id <> auth.uid()
  order by p.overload_score desc nulls last;
$$;

revoke execute on function public.create_team(text), public.join_team(text), public.leave_team(),
  public.team_summary(), public.team_trends(int), public.team_shared_alerts() from public, anon;
grant execute on function public.create_team(text), public.join_team(text), public.leave_team(),
  public.team_summary(), public.team_trends(int), public.team_shared_alerts() to authenticated;
