-- SQL 37: Creative Ideas. One reel idea every three days. Home shows a short teaser; the full idea opens only
-- for creators whose profile has the basics (Instagram/YouTube, category, city: the same check as
-- "Who viewed your profile", has_profile_basics from SQL 31). The check is done here in the database, so the
-- full idea never reaches anyone without a complete profile.
-- Additive only: new tables and functions, one new email setting (on by default) and Edition #001 as a DRAFT.
-- Deletes nothing, changes no existing rows, safe to run more than once. Nothing is published or emailed.

-- ---------------------------------------------------------------------------
-- Editions. Members can't read this table directly: only through the two functions below.
-- ---------------------------------------------------------------------------
create table if not exists creative_ideas (
  id uuid primary key default gen_random_uuid(),
  edition int not null unique check (edition between 1 and 9999),
  title text not null check (char_length(title) between 3 and 120),
  teaser text not null check (char_length(teaser) between 3 and 300),
  intro text not null default '' check (char_length(intro) <= 600),
  examples text not null default '' check (char_length(examples) <= 2000),
  how_to text not null default '' check (char_length(how_to) <= 1000),
  end_with text not null default '' check (char_length(end_with) <= 300),
  call_to_action text not null default '' check (char_length(call_to_action) <= 600),
  hashtags text[] not null default '{}',
  email_subject text not null default '' check (char_length(email_subject) <= 150),
  email_body text not null default '' check (char_length(email_body) <= 1000),
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published', 'unpublished')),
  publish_at timestamptz,
  published_at timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table creative_ideas enable row level security;
-- No policies on purpose: signed-in members and visitors can't read it. Admin pages use the secret key.
revoke all on creative_ideas from anon, authenticated;

-- ---------------------------------------------------------------------------
-- One row per member, edition and action, so nothing is counted twice.
-- impression = saw the Home card, card_click = tapped "Discover the Idea", email_click = opened Home from the
-- email, gate_shown = asked to complete their profile, complete_started = tapped "Complete My Profile",
-- unlock = opened the full idea.
-- ---------------------------------------------------------------------------
create table if not exists creative_idea_events (
  idea_id uuid not null references creative_ideas on delete cascade,
  user_id uuid not null references creator_profiles on delete cascade,
  kind text not null check (kind in ('impression', 'card_click', 'email_click', 'gate_shown', 'complete_started', 'unlock')),
  source text check (source in ('home', 'email', 'share')),
  created_at timestamptz not null default now(),
  primary key (idea_id, user_id, kind)
);
alter table creative_idea_events enable row level security;
revoke all on creative_idea_events from anon, authenticated;

-- Who was emailed about which edition, so nobody gets the same edition twice.
create table if not exists creative_idea_emails (
  idea_id uuid not null references creative_ideas on delete cascade,
  user_id uuid not null references creator_profiles on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (idea_id, user_id)
);
alter table creative_idea_emails enable row level security;
revoke all on creative_idea_emails from anon, authenticated;

-- ---------------------------------------------------------------------------
-- What members can see
-- ---------------------------------------------------------------------------

-- Teasers of every published edition, newest first (the Home card and the list of earlier ideas).
create or replace function creative_idea_teasers()
returns table (edition int, title text, teaser text, published_at timestamptz)
language sql stable security definer set search_path = public as $$
  select i.edition, i.title, i.teaser, i.published_at
  from creative_ideas i
  where i.status = 'published' and i.published_at is not null
  order by i.published_at desc
  limit 100
$$;

-- The full idea, only for a creator with a complete profile. Also counts the unlock (once per creator).
create or replace function creative_idea_full(p_edition int, p_source text default null)
returns table (edition int, title text, teaser text, intro text, examples text, how_to text, end_with text,
  call_to_action text, hashtags text[], published_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare me uuid := (select auth.uid()); idea creative_ideas;
begin
  if me is null or not has_profile_basics(me) then return; end if;
  select * into idea from creative_ideas i where i.edition = p_edition and i.status = 'published';
  if not found then return; end if;
  insert into creative_idea_events (idea_id, user_id, kind, source)
  values (idea.id, me, 'unlock', case when p_source in ('home', 'email', 'share') then p_source end)
  on conflict do nothing;
  return query select idea.edition, idea.title, idea.teaser, idea.intro, idea.examples, idea.how_to, idea.end_with,
    idea.call_to_action, idea.hashtags, idea.published_at;
end $$;

-- Counts one action for the signed-in creator (the first time only).
create or replace function track_creative_idea(p_edition int, p_kind text, p_source text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := (select auth.uid()); iid uuid;
begin
  if me is null or p_kind not in ('impression', 'card_click', 'email_click', 'gate_shown', 'complete_started') then return; end if;
  if not exists (select 1 from creator_profiles where user_id = me) then return; end if;
  select id into iid from creative_ideas where edition = p_edition and status = 'published';
  if iid is null then return; end if;
  insert into creative_idea_events (idea_id, user_id, kind, source)
  values (iid, me, p_kind, case when p_source in ('home', 'email', 'share') then p_source end)
  on conflict do nothing;
end $$;

revoke all on function creative_idea_teasers() from public, anon;
revoke all on function creative_idea_full(int, text) from public, anon;
revoke all on function track_creative_idea(int, text, text) from public, anon;
grant execute on function creative_idea_teasers() to authenticated;
grant execute on function creative_idea_full(int, text) to authenticated;
grant execute on function track_creative_idea(int, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- "Creative Ideas" email setting: on for everyone, one tap to turn off.
-- ---------------------------------------------------------------------------
alter table email_settings add column if not exists ideas boolean not null default true;

-- ---------------------------------------------------------------------------
-- Edition #001, as a DRAFT (not on Home, not emailed until the admin publishes it).
-- ---------------------------------------------------------------------------
insert into creative_ideas (edition, title, teaser, intro, examples, how_to, end_with, call_to_action, hashtags, email_subject, email_body)
values (
  1,
  'Don''t follow the trend. Start one.',
  'We all know someone who drives us crazy, yet we wouldn''t trade them for anyone else.',
  E'Too familiar to ignore.\nToo different to tolerate.\nWe all know someone like that.',
  E'Best friends: One loves making plans, the other cancels them.\nCouples: One wants to save money, the other has a shopping cart ready.\nSiblings: One keeps everything organised, the other creates chaos.\nColleagues: One takes deadlines seriously, the other is always on a chai break.\nTravel buddies: One plans the entire itinerary, the other just shows up.',
  'Show your contrasting personalities through funny situations, expressions, conversations or quick transitions.',
  E'Too familiar to ignore.\nToo different to tolerate.',
  E'Make a reel. Tag that person. Give it your own creative twist.',
  array['#TooFamiliarTooDifferent', '#Peerpop'],
  'What if the next Instagram trend started with you?',
  E'We all know someone who drives us crazy, yet we wouldn''t trade them for anyone else.\n\nWe''ve turned that feeling into your next reel idea.'
)
on conflict (edition) do nothing;
