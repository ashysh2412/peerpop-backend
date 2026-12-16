-- SQL 33: Brand collabs. A brand/agency posts a requirement; creators tap "I'm in";
-- the brand sees who is interested and opens their profile.
-- Additive only: two new tables and three small functions. No existing row or table is changed.

-- 1. A brand collab: one requirement from a brand/agency login.
create table if not exists brand_collabs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organisation_profiles (user_id) on delete cascade,
  requirement text not null check (char_length(trim(requirement)) between 5 and 200),
  city_slug text references cities,             -- null = anywhere in India
  niche niche,                                  -- null = any niche
  followers text not null default 'any' check (followers in
    ('0_1k', '1k_5k', '5k_10k', '10k_25k', '25k_50k', '50k_1l', '1l_5l', '5l_plus', 'any')),
  status text not null default 'open' check (status in ('open', 'closed')),
  closes_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now()
);
create index if not exists brand_collabs_open on brand_collabs (closes_at) where status = 'open';
create index if not exists brand_collabs_org on brand_collabs (org_id, created_at desc);

-- 2. "I'm in" from a creator on a brand collab. One per creator per collab.
create table if not exists brand_collab_interests (
  collab_id uuid not null references brand_collabs on delete cascade,
  creator_id uuid not null references creator_profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (collab_id, creator_id)
);
create index if not exists brand_collab_interests_creator on brand_collab_interests (creator_id);

-- 3. Who can do what.
alter table brand_collabs enable row level security;
alter table brand_collab_interests enable row level security;
revoke all on brand_collabs, brand_collab_interests from anon, authenticated;
grant select, insert on brand_collabs to authenticated;
grant update (status, closes_at) on brand_collabs to authenticated;
grant select, insert, delete on brand_collab_interests to authenticated;

-- The brand sees and changes only its own collabs (creators read them through open_brand_collabs()).
drop policy if exists brand_collabs_read on brand_collabs;
create policy brand_collabs_read on brand_collabs for select to authenticated using (org_id = (select auth.uid()));
drop policy if exists brand_collabs_insert on brand_collabs;
create policy brand_collabs_insert on brand_collabs for insert to authenticated
  with check (org_id = (select auth.uid()) and is_organisation((select auth.uid())));
drop policy if exists brand_collabs_update on brand_collabs;
create policy brand_collabs_update on brand_collabs for update to authenticated
  using (org_id = (select auth.uid())) with check (org_id = (select auth.uid()));

-- Is this brand collab open for "I'm in"? (Creators can't read brand_collabs rows directly.)
create or replace function brand_collab_is_open(p_collab uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from brand_collabs where id = p_collab and status = 'open' and closes_at > now());
$$;
revoke all on function brand_collab_is_open(uuid) from public, anon;
grant execute on function brand_collab_is_open(uuid) to authenticated;

-- A creator adds / removes only their own "I'm in", only on an open collab. The brand reads
-- the "I'm in"s on its own collabs.
drop policy if exists brand_interests_read on brand_collab_interests;
create policy brand_interests_read on brand_collab_interests for select to authenticated using (
  creator_id = (select auth.uid())
  or exists (select 1 from brand_collabs b where b.id = collab_id and b.org_id = (select auth.uid()))
);
drop policy if exists brand_interests_insert on brand_collab_interests;
create policy brand_interests_insert on brand_collab_interests for insert to authenticated with check (
  creator_id = (select auth.uid())
  and not is_organisation((select auth.uid()))
  and brand_collab_is_open(collab_id)
);
drop policy if exists brand_interests_delete on brand_collab_interests;
create policy brand_interests_delete on brand_collab_interests for delete to authenticated
  using (creator_id = (select auth.uid()));

-- 4. Open brand collabs for creators, with the brand's public name and links (never its email).
create or replace function open_brand_collabs()
returns table (
  id uuid, org_id uuid, requirement text, city_slug text, niche text, followers text, closes_at timestamptz, created_at timestamptz,
  org_name text, org_type text, industry text, website_url text, instagram_handle text,
  interested bigint, i_am_in boolean
)
language sql stable security definer set search_path = public as $$
  select b.id, b.org_id, b.requirement, b.city_slug, b.niche::text, b.followers, b.closes_at, b.created_at,
         o.org_name, o.org_type, o.industry, o.website_url, o.instagram_handle,
         (select count(*) from brand_collab_interests i where i.collab_id = b.id),
         exists (select 1 from brand_collab_interests i where i.collab_id = b.id and i.creator_id = (select auth.uid()))
  from brand_collabs b
  join organisation_profiles o on o.user_id = b.org_id
  where b.status = 'open' and b.closes_at > now()
  order by b.created_at desc
  limit 100;
$$;
revoke all on function open_brand_collabs() from public, anon;
grant execute on function open_brand_collabs() to authenticated;

-- 5. Interested creators on one of the caller's brand collabs. They said "I'm in" to this brand,
--    so the brand sees their name, photo, city, niches and biggest follower count (as on search).
create or replace function brand_collab_applicants(p_collab uuid)
returns table (
  creator_id uuid, handle text, display_name text, photo_path text, city_slug text, niches text[],
  is_listed boolean, max_followers bigint, instagram_handle text, created_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select cp.user_id, cp.handle, cp.display_name, cp.photo_path, cp.city_slug, cp.niches::text[],
         cp.is_listed, audience.followers,
         (select pa.handle from platform_accounts pa where pa.user_id = cp.user_id and pa.platform = 'instagram' limit 1),
         i.created_at
  from brand_collab_interests i
  join brand_collabs b on b.id = i.collab_id and b.org_id = (select auth.uid())
  join creator_profiles cp on cp.user_id = i.creator_id
  left join lateral (
    select max(case when pa.source = 'verified' then s.followers else pa.self_followers end) as followers
    from platform_accounts pa
    left join account_stats s on s.account_id = pa.id
    where pa.user_id = cp.user_id
  ) audience on true
  where i.collab_id = p_collab
  order by i.created_at desc;
$$;
revoke all on function brand_collab_applicants(uuid) from public, anon;
grant execute on function brand_collab_applicants(uuid) to authenticated;

-- 6. Chat between a brand/agency and a creator, inside Peerpop. Allowed only once the creator
--    has said "I'm in" to one of that brand's collabs. One chat per brand + creator pair.
create table if not exists brand_messages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organisation_profiles (user_id) on delete cascade,
  creator_id uuid not null references creator_profiles (user_id) on delete cascade,
  sender_id uuid not null,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint brand_message_sender check (sender_id = org_id or sender_id = creator_id)
);
create index if not exists brand_messages_pair on brand_messages (org_id, creator_id, created_at desc);
create index if not exists brand_messages_creator on brand_messages (creator_id, created_at desc);

-- Can this brand and this creator chat? (The creator said "I'm in" to one of the brand's collabs.)
create or replace function brand_chat_allowed(p_org uuid, p_creator uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from brand_collab_interests i join brand_collabs b on b.id = i.collab_id
    where b.org_id = p_org and i.creator_id = p_creator
  );
$$;
revoke all on function brand_chat_allowed(uuid, uuid) from public, anon;
grant execute on function brand_chat_allowed(uuid, uuid) to authenticated;

-- How many brand-chat messages this login sent in the last day (for the no-flooding rule).
create or replace function brand_messages_sent_today() returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from brand_messages where sender_id = (select auth.uid()) and created_at > now() - interval '1 day';
$$;
revoke all on function brand_messages_sent_today() from public, anon;
grant execute on function brand_messages_sent_today() to authenticated;

alter table brand_messages enable row level security;
revoke all on brand_messages from anon, authenticated;
grant select, insert on brand_messages to authenticated;
drop policy if exists brand_messages_read on brand_messages;
create policy brand_messages_read on brand_messages for select to authenticated
  using ((select auth.uid()) in (org_id, creator_id));
drop policy if exists brand_messages_insert on brand_messages;
create policy brand_messages_insert on brand_messages for insert to authenticated with check (
  sender_id = (select auth.uid())
  and brand_chat_allowed(org_id, creator_id)
  -- No flooding: at most 200 messages a day from one login.
  and brand_messages_sent_today() < 200
);

-- Opening a chat marks what the other side sent as read.
create or replace function mark_brand_messages_read(p_org uuid, p_creator uuid) returns void
language sql security definer set search_path = public as $$
  update brand_messages set read_at = now()
  where org_id = p_org and creator_id = p_creator and read_at is null
    and sender_id <> (select auth.uid()) and (select auth.uid()) in (p_org, p_creator);
$$;
revoke all on function mark_brand_messages_read(uuid, uuid) from public, anon;
grant execute on function mark_brand_messages_read(uuid, uuid) to authenticated;

-- My brand chats, newest first: for a creator the brands, for a brand the creators.
create or replace function my_brand_chats()
returns table (
  org_id uuid, creator_id uuid, org_name text, org_type text,
  creator_handle text, creator_name text, creator_photo text,
  last_body text, last_at timestamptz, last_from_me boolean, unread bigint
)
language sql stable security definer set search_path = public as $$
  with mine as (
    select * from brand_messages where (select auth.uid()) in (org_id, creator_id)
  ), last as (
    select distinct on (org_id, creator_id) * from mine order by org_id, creator_id, created_at desc
  )
  select l.org_id, l.creator_id, o.org_name, o.org_type, cp.handle, cp.display_name, cp.photo_path,
         l.body, l.created_at, l.sender_id = (select auth.uid()),
         (select count(*) from mine m where m.org_id = l.org_id and m.creator_id = l.creator_id
            and m.read_at is null and m.sender_id <> (select auth.uid()))
  from last l
  join organisation_profiles o on o.user_id = l.org_id
  join creator_profiles cp on cp.user_id = l.creator_id
  order by l.created_at desc
  limit 200;
$$;
revoke all on function my_brand_chats() from public, anon;
grant execute on function my_brand_chats() to authenticated;

-- The brand's public name for a creator's chat header (only when they may chat).
create or replace function brand_chat_org(p_org uuid)
returns table (org_name text, org_type text, industry text, website_url text, instagram_handle text)
language sql stable security definer set search_path = public as $$
  select o.org_name, o.org_type, o.industry, o.website_url, o.instagram_handle
  from organisation_profiles o
  where o.user_id = p_org and brand_chat_allowed(p_org, (select auth.uid()));
$$;
revoke all on function brand_chat_org(uuid) from public, anon;
grant execute on function brand_chat_org(uuid) to authenticated;

-- The creator's name and photo for a brand's chat header (also for private profiles,
-- since they said "I'm in" to this brand). Nothing for anyone else.
create or replace function brand_chat_creator(p_handle text)
returns table (user_id uuid, handle text, display_name text, photo_path text, city_slug text, niches text[], is_listed boolean)
language sql stable security definer set search_path = public as $$
  select cp.user_id, cp.handle, cp.display_name, cp.photo_path, cp.city_slug, cp.niches::text[], cp.is_listed
  from creator_profiles cp
  where cp.handle = lower(p_handle) and brand_chat_allowed((select auth.uid()), cp.user_id);
$$;
revoke all on function brand_chat_creator(text) from public, anon;
grant execute on function brand_chat_creator(text) to authenticated;
