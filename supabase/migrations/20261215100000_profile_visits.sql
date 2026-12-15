-- SQL 31: Who viewed your profile.
-- Additive only: two new tables and a few functions. No existing row changes.
-- The only change to something old: the bell's list of allowed kinds gets one more ('profile_view').
-- Safe to run more than once.
--
-- How it works:
-- 1. When a signed-in creator or brand/agency opens a creator's profile, it is saved once per person per day.
--    Not saved: your own profile, the Peerpop account, blocked pairs, people who "Browse privately".
-- 2. Everyone sees HOW MANY people viewed them (last 30 days).
-- 3. WHO viewed you is shown only once your profile has the basics: Instagram/YouTube, category and city.
--    The database checks this too, so it can't be skipped.
-- 4. Brands and agencies show as "A fashion brand from Mumbai" (no name).
-- 5. At most one bell a day ("New people viewed your profile"), only when there are new viewers. No emails.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists profile_visits (
  viewed_id uuid not null references creator_profiles on delete cascade,
  -- A creator or a brand/agency login.
  viewer_id uuid not null references auth.users on delete cascade,
  day date not null default ((now() at time zone 'Asia/Kolkata')::date),
  viewed_at timestamptz not null default now(),
  primary key (viewed_id, viewer_id, day)
);
create index if not exists profile_visits_recent on profile_visits (viewed_id, viewed_at desc);
alter table profile_visits enable row level security;
revoke all on profile_visits from anon, authenticated;

create table if not exists profile_visit_prefs (
  user_id uuid primary key references creator_profiles on delete cascade,
  browse_privately boolean not null default false,
  -- Last time they opened "Who viewed your profile" (viewers after this are "new").
  seen_at timestamptz,
  -- Last "New people viewed your profile" bell.
  belled_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table profile_visit_prefs enable row level security;
revoke all on profile_visit_prefs from anon, authenticated;
grant select on profile_visit_prefs to authenticated;
drop policy if exists own_visit_prefs on profile_visit_prefs;
create policy own_visit_prefs on profile_visit_prefs for select to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Instagram/YouTube + category + city: the same three things the Home pop-up asks for.
create or replace function has_profile_basics(who uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from creator_profiles p
    where p.user_id = who
      and p.city_slug is not null
      and coalesce(array_length(p.niches, 1), 0) > 0
      and exists (
        select 1 from platform_accounts a
        where a.user_id = who and a.platform::text in ('instagram', 'youtube')
          and (coalesce(trim(a.url), '') <> '' or coalesce(trim(a.handle), '') <> '')
      )
  )
$$;

create or replace function browses_privately_now(who uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select browse_privately from profile_visit_prefs where user_id = who), false)
$$;

-- The viewers someone may be told about: listed creators and brands/agencies, never blocked ones
-- or people who now browse privately. One row per viewer, newest visit first.
create or replace function visible_profile_visits(target uuid, since timestamptz)
returns table (viewer_id uuid, viewed_at timestamptz, times integer)
language sql stable security definer set search_path = public as $$
  select v.viewer_id, max(v.viewed_at), count(*)::integer
  from profile_visits v
  where v.viewed_id = target
    and v.viewed_at >= since
    and not browses_privately_now(v.viewer_id)
    and not is_blocked_between(v.viewer_id, target)
    and (
      exists (select 1 from creator_profiles p where p.user_id = v.viewer_id and p.is_listed)
      or exists (select 1 from organisation_profiles o where o.user_id = v.viewer_id)
    )
  group by v.viewer_id
$$;

-- ---------------------------------------------------------------------------
-- What the app calls
-- ---------------------------------------------------------------------------

-- Opening a creator's profile.
create or replace function log_profile_visit(target uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null or target is null or me = target then return; end if;
  if exists (select 1 from official_accounts where user_id = me) then return; end if;
  if browses_privately_now(me) or is_blocked_between(me, target) then return; end if;
  if not exists (select 1 from creator_profiles where user_id = target) then return; end if;
  if not exists (select 1 from creator_profiles where user_id = me)
     and not exists (select 1 from organisation_profiles where user_id = me) then return; end if;
  insert into profile_visits (viewed_id, viewer_id) values (target, me)
  on conflict (viewed_id, viewer_id, day) do update set viewed_at = now();
end $$;

-- Numbers for Home and the views page: viewers in the last 30 days, how many are new since
-- you last looked, whether you can see names yet, and whether you browse privately.
create or replace function my_profile_visit_summary()
returns table (total integer, fresh integer, unlocked boolean, private boolean)
language sql stable security definer set search_path = public as $$
  with v as (select * from visible_profile_visits((select auth.uid()), now() - interval '30 days')),
       pr as (select seen_at from profile_visit_prefs where user_id = (select auth.uid()))
  select
    (select count(*)::integer from v),
    (select count(*)::integer from v where v.viewed_at > coalesce((select seen_at from pr), '-infinity'::timestamptz)),
    has_profile_basics((select auth.uid())),
    browses_privately_now((select auth.uid()))
$$;

-- Who viewed me (last 30 days). Empty until my basics are done, or while I browse privately.
create or replace function my_profile_visitors()
returns table (
  viewer_type text, user_id uuid, handle text, display_name text, photo_path text,
  city_slug text, skills text[], niches text[], industry text, viewed_at timestamptz, times integer
)
language sql stable security definer set search_path = public as $$
  select
    coalesce(o.org_type, 'creator'),
    case when o.user_id is null then v.viewer_id end,
    p.handle, p.display_name, p.photo_path,
    coalesce(p.city_slug, o.city_slug),
    coalesce(p.skills::text[], '{}'), coalesce(p.niches::text[], '{}'),
    o.industry, v.viewed_at, v.times
  from visible_profile_visits((select auth.uid()), now() - interval '30 days') v
  left join creator_profiles p on p.user_id = v.viewer_id
  left join organisation_profiles o on o.user_id = v.viewer_id
  where has_profile_basics((select auth.uid()))
    and not browses_privately_now((select auth.uid()))
  order by v.viewed_at desc
  limit 100
$$;

-- Opening "Who viewed your profile": everyone up to now counts as seen.
create or replace function mark_profile_visits_seen() returns void
language sql security definer set search_path = public as $$
  insert into profile_visit_prefs (user_id, seen_at)
  select (select auth.uid()), now()
  where exists (select 1 from creator_profiles where user_id = (select auth.uid()))
  on conflict (user_id) do update set seen_at = now(), updated_at = now()
$$;

create or replace function set_browse_privately(on_off boolean) returns void
language sql security definer set search_path = public as $$
  insert into profile_visit_prefs (user_id, browse_privately)
  select (select auth.uid()), on_off
  where exists (select 1 from creator_profiles where user_id = (select auth.uid()))
  on conflict (user_id) do update set browse_privately = on_off, updated_at = now()
$$;

-- ---------------------------------------------------------------------------
-- The bell: called when a creator opens Home. At most one a day, only for new viewers.
-- ---------------------------------------------------------------------------

alter table notifications drop constraint if exists notifications_kind_check;
alter table notifications add constraint notifications_kind_check check (kind in
  ('connection_request','connection_accepted','collab_interest','collab_accepted','post_like','post_comment','collab_new',
   'group_request','group_accepted','new_member','spotlight_award','spotlight_live','profile_view'));

create or replace function profile_visit_bell() returns integer
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  pr profile_visit_prefs;
  sender uuid;
  n integer;
begin
  if me is null or not exists (select 1 from creator_profiles where user_id = me) then return 0; end if;
  select * into pr from profile_visit_prefs where user_id = me;
  if pr.belled_at is not null and pr.belled_at > now() - interval '20 hours' then return 0; end if;
  select count(*) into n
  from visible_profile_visits(me, greatest(coalesce(pr.seen_at, '-infinity'), coalesce(pr.belled_at, '-infinity'), now() - interval '30 days'));
  if n = 0 then return 0; end if;
  select user_id into sender from official_accounts order by created_at limit 1;
  insert into notifications (user_id, kind, actor_id) values (me, 'profile_view', sender);
  insert into profile_visit_prefs (user_id, belled_at) values (me, now())
  on conflict (user_id) do update set belled_at = now(), updated_at = now();
  -- Keep the table small: visits older than 90 days are no longer shown anywhere.
  delete from profile_visits where viewed_id = me and viewed_at < now() - interval '90 days';
  return n;
end $$;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------

revoke all on function has_profile_basics(uuid) from public, anon, authenticated;
revoke all on function browses_privately_now(uuid) from public, anon, authenticated;
revoke all on function visible_profile_visits(uuid, timestamptz) from public, anon, authenticated;
revoke all on function log_profile_visit(uuid) from public, anon;
revoke all on function my_profile_visit_summary() from public, anon;
revoke all on function my_profile_visitors() from public, anon;
revoke all on function mark_profile_visits_seen() from public, anon;
revoke all on function set_browse_privately(boolean) from public, anon;
revoke all on function profile_visit_bell() from public, anon;
grant execute on function log_profile_visit(uuid) to authenticated;
grant execute on function my_profile_visit_summary() to authenticated;
grant execute on function my_profile_visitors() to authenticated;
grant execute on function mark_profile_visits_seen() to authenticated;
grant execute on function set_browse_privately(boolean) to authenticated;
grant execute on function profile_visit_bell() to authenticated;
grant execute on function has_profile_basics(uuid) to service_role;
