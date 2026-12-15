-- SQL 30: Brand / Agency accounts (registration + login only).
-- Additive only: two new tables, one helper, two safety triggers, and "creators only" rules
-- that apply ONLY to brand/agency logins. No existing row or table is changed.

-- 1. One row per brand/agency login. A login is EITHER a creator (creator_profiles row)
--    OR an organisation (this row), never both. The email lives in Supabase Auth, as for creators.
create table if not exists organisation_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  org_type text not null check (org_type in ('brand', 'agency')),
  org_name text not null check (char_length(trim(org_name)) between 2 and 80),
  contact_name text not null check (char_length(trim(contact_name)) between 2 and 80),
  industry text not null check (industry in ('fashion', 'beauty', 'food', 'fitness', 'tech', 'travel',
    'education', 'finance', 'home', 'entertainment', 'gaming', 'auto', 'marketing', 'other')),
  city_slug text not null references cities,
  website_url text check (website_url ~* '^https?://[^ ]+\.[^ ]+$' and char_length(website_url) <= 200),
  instagram_handle text check (instagram_handle ~ '^[A-Za-z0-9._]{1,30}$'),
  constraint website_or_instagram check (website_url is not null or instagram_handle is not null),
  signup_source text check (char_length(signup_source) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists organisation_profiles_updated_at on organisation_profiles;
create trigger organisation_profiles_updated_at before update on organisation_profiles
  for each row execute function set_updated_at();

-- 2. Is this login a brand/agency? Used by the rules below.
create or replace function is_organisation(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organisation_profiles where user_id = p_user);
$$;
revoke all on function is_organisation(uuid) from public, anon;
grant execute on function is_organisation(uuid) to authenticated, service_role;

-- 3. Safety net, even for server code: a creator can't become an organisation and vice versa.
create or replace function block_mixed_account() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'creator_profiles' and exists (select 1 from organisation_profiles where user_id = new.user_id) then
    raise exception 'This login is a brand/agency account' using errcode = '42501';
  end if;
  if tg_table_name = 'organisation_profiles' and exists (select 1 from creator_profiles where user_id = new.user_id) then
    raise exception 'This login is a creator account' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists creator_not_organisation on creator_profiles;
create trigger creator_not_organisation before insert on creator_profiles
  for each row execute function block_mixed_account();
drop trigger if exists organisation_not_creator on organisation_profiles;
create trigger organisation_not_creator before insert on organisation_profiles
  for each row execute function block_mixed_account();

-- 4. Who can see / change an organisation row: only its owner (admin reads with the secret key).
--    Brand vs agency (org_type) can't be changed by the user after sign-up.
alter table organisation_profiles enable row level security;
revoke all on organisation_profiles from anon, authenticated;
grant select, insert on organisation_profiles to authenticated;
grant update (org_name, contact_name, industry, city_slug, website_url, instagram_handle) on organisation_profiles to authenticated;
drop policy if exists org_read on organisation_profiles;
create policy org_read on organisation_profiles for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists org_insert on organisation_profiles;
create policy org_insert on organisation_profiles for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists org_update on organisation_profiles;
create policy org_update on organisation_profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 5. Creators-only actions: brand/agency logins can't post, comment, like, connect, message,
--    join groups or apply to collabs (until we build those stages). Creators are unaffected.
do $$
declare t text;
begin
  foreach t in array array['posts', 'post_comments', 'post_likes', 'collab_posts', 'collab_interests',
    'connections', 'messages', 'groups', 'group_members', 'platform_accounts', 'profile_videos', 'creator_contacts'] loop
    execute format('drop policy if exists creators_only on %I', t);
    execute format('create policy creators_only on %I as restrictive for insert to authenticated with check (not is_organisation((select auth.uid())))', t);
  end loop;
end $$;

-- 6. Analytics, kept apart from creator numbers. Written only by the server (secret key).
create table if not exists organisation_signup_events (
  id bigserial primary key,
  visit_id uuid not null,              -- one per visit to the registration page (no personal data)
  event text not null check (event in ('opened', 'started', 'code_sent', 'verified', 'completed')),
  org_type text check (org_type in ('brand', 'agency')),
  source text check (char_length(source) <= 100),   -- e.g. utm_source from an ad link
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists organisation_signup_events_created on organisation_signup_events (created_at);
alter table organisation_signup_events enable row level security;
revoke all on organisation_signup_events from anon, authenticated;

create table if not exists organisation_visits (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
alter table organisation_visits enable row level security;
revoke all on organisation_visits from anon, authenticated;
