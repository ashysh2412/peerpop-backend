-- SQL 27: Peerpop Spotlight (creator recognition).
-- Adds three tables, two columns on posts and two bell types. Deletes nothing,
-- changes no existing rows, and is safe to run more than once.

-- ---------------------------------------------------------------------------
-- One Spotlight (a recognition event), e.g. "Top Instagram Creators" on 10 Dec.
-- ---------------------------------------------------------------------------
create table if not exists spotlight_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  category text not null check (char_length(category) between 1 and 80),
  description text not null default '' check (char_length(description) <= 600),
  platform text not null check (platform in ('instagram', 'youtube')),
  -- How many creators the admin plans to feature (shown as "2 of 3 picked").
  target_count int not null default 3 check (target_count between 1 and 20),
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  publish_at timestamptz,
  published_at timestamptz,
  post_id uuid references posts on delete set null,
  -- Set once the bells went out, so a retry never sends them twice.
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists spotlight_events_due on spotlight_events (publish_at) where status = 'scheduled';

-- ---------------------------------------------------------------------------
-- One creator in one Spotlight. This is the permanent record behind the badge.
-- ---------------------------------------------------------------------------
create table if not exists spotlight_awards (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references spotlight_events on delete cascade,
  user_id uuid not null references creator_profiles on delete cascade,
  platform text not null check (platform in ('instagram', 'youtube')),
  -- The follower/subscriber count on the day, and where it came from.
  follower_count bigint check (follower_count between 0 and 1000000000),
  count_source text not null default 'admin_checked' check (count_source in ('verified', 'admin_checked')),
  awarded_at timestamptz,
  status text not null default 'active' check (status in ('active', 'revoked')),
  revoked_at timestamptz,
  email_status text not null default 'pending' check (email_status in ('pending', 'sending', 'sent', 'failed', 'skipped')),
  email_sent_at timestamptz,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  -- One badge per creator per Spotlight, however often Publish is pressed.
  unique (event_id, user_id)
);
create index if not exists spotlight_awards_user on spotlight_awards (user_id, awarded_at desc);

-- ---------------------------------------------------------------------------
-- Activity for the admin numbers: post seen, profile opened from the post,
-- Story card downloaded, email button clicked.
-- ---------------------------------------------------------------------------
create table if not exists spotlight_activity (
  id bigint generated always as identity primary key,
  event_id uuid not null references spotlight_events on delete cascade,
  user_id uuid references creator_profiles on delete cascade,
  kind text not null check (kind in ('view', 'profile_click', 'card_download', 'email_click')),
  target_user_id uuid references creator_profiles on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists spotlight_activity_event on spotlight_activity (event_id, kind);
-- A member's "seen" counts once per Spotlight.
create unique index if not exists spotlight_activity_one_view on spotlight_activity (event_id, user_id) where kind = 'view';

-- ---------------------------------------------------------------------------
-- The feed post: which Spotlight it shows, and until when it stays on top.
-- ---------------------------------------------------------------------------
alter table posts add column if not exists spotlight_event_id uuid references spotlight_events on delete set null;
alter table posts add column if not exists pinned_until timestamptz;
-- One feed post per Spotlight, even if Publish runs twice.
create unique index if not exists posts_one_per_spotlight on posts (spotlight_event_id) where spotlight_event_id is not null;
create index if not exists posts_pinned on posts (pinned_until) where pinned_until is not null;

-- Members can't pin their own posts or dress them up as a Spotlight.
create or replace function guard_post_spotlight() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_client_role() then return new; end if;
  if tg_op = 'INSERT' then
    new.spotlight_event_id := null;
    new.pinned_until := null;
  else
    new.spotlight_event_id := old.spotlight_event_id;
    new.pinned_until := old.pinned_until;
  end if;
  return new;
end $$;
drop trigger if exists posts_guard_spotlight on posts;
create trigger posts_guard_spotlight before insert or update on posts
  for each row execute function guard_post_spotlight();

-- ---------------------------------------------------------------------------
-- Who can read what. Only the server (admin) writes events and awards.
-- ---------------------------------------------------------------------------
alter table spotlight_events enable row level security;
alter table spotlight_awards enable row level security;
alter table spotlight_activity enable row level security;

drop policy if exists spotlight_events_read on spotlight_events;
create policy spotlight_events_read on spotlight_events for select using (status = 'published');

drop policy if exists spotlight_awards_read on spotlight_awards;
create policy spotlight_awards_read on spotlight_awards for select using (
  status = 'active' and exists (select 1 from spotlight_events e where e.id = event_id and e.status = 'published')
);

-- Members add their own activity rows; nobody reads them except the server.
drop policy if exists spotlight_activity_insert on spotlight_activity;
create policy spotlight_activity_insert on spotlight_activity for insert to authenticated
  with check (user_id = (select auth.uid()) and kind in ('view', 'profile_click', 'card_download'));
grant insert on spotlight_activity to authenticated;
grant select on spotlight_events, spotlight_awards to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Bells: the featured creators, and everyone else.
-- ---------------------------------------------------------------------------
alter table notifications drop constraint if exists notifications_kind_check;
alter table notifications add constraint notifications_kind_check check (kind in
  ('connection_request','connection_accepted','collab_interest','collab_accepted','post_like','post_comment','collab_new',
   'group_request','group_accepted','new_member','spotlight_award','spotlight_live'));

-- Sends the Spotlight bells once. Running it again sends nothing new.
create or replace function spotlight_notify(p_event uuid) returns int
language plpgsql security definer set search_path = public as $$
declare
  e spotlight_events;
  sender uuid;
  n int := 0;
  m int := 0;
begin
  select * into e from spotlight_events where id = p_event;
  if e.id is null or e.status <> 'published' or e.post_id is null then return 0; end if;
  select user_id into sender from official_accounts order by created_at limit 1;

  -- Featured creators.
  insert into notifications (user_id, kind, actor_id, entity_id)
  select a.user_id, 'spotlight_award', sender, e.post_id
  from spotlight_awards a
  where a.event_id = e.id and a.status = 'active' and a.notified_at is null
    and not exists (select 1 from notifications x where x.user_id = a.user_id and x.kind = 'spotlight_award' and x.entity_id = e.post_id);
  get diagnostics n = row_count;
  update spotlight_awards set notified_at = now() where event_id = e.id and status = 'active' and notified_at is null;

  -- Everyone else, once per Spotlight.
  if e.notified_at is null then
    insert into notifications (user_id, kind, actor_id, entity_id)
    select p.user_id, 'spotlight_live', sender, e.post_id
    from creator_profiles p
    where p.user_id not in (select user_id from spotlight_awards where event_id = e.id)
      and p.user_id not in (select user_id from official_accounts)
      and not exists (select 1 from notifications x where x.user_id = p.user_id and x.kind = 'spotlight_live' and x.entity_id = e.post_id);
    get diagnostics m = row_count;
    update spotlight_events set notified_at = now() where id = e.id;
  end if;
  return n + m;
end $$;
revoke all on function spotlight_notify(uuid) from public, anon, authenticated;
grant execute on function spotlight_notify(uuid) to service_role;
