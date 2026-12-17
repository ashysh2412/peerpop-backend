-- SQL 34: Peerpop Spotlight weekly editions (editorial, e.g. "Edition 001 · Video Editors").
-- Builds on SQL 27. Adds columns and activity types only. Deletes nothing, changes no existing
-- rows, and is safe to run more than once. The 10 Dec Spotlight stays exactly as it is.

-- ---------------------------------------------------------------------------
-- An edition: number, tagline, the bell wording, and no follower counts.
-- ---------------------------------------------------------------------------
alter table spotlight_events add column if not exists kind text not null default 'audience';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'spotlight_events_kind_check') then
    alter table spotlight_events add constraint spotlight_events_kind_check check (kind in ('audience', 'edition'));
  end if;
end $$;
alter table spotlight_events add column if not exists edition int;
alter table spotlight_events add column if not exists tagline text not null default '';
alter table spotlight_events add column if not exists bell_featured text;
alter table spotlight_events add column if not exists bell_everyone text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'spotlight_events_edition_text_check') then
    alter table spotlight_events add constraint spotlight_events_edition_text_check check (
      (edition is null or edition between 1 and 9999)
      and char_length(tagline) <= 160
      and (bell_featured is null or char_length(bell_featured) <= 300)
      and (bell_everyone is null or char_length(bell_everyone) <= 300)
    );
  end if;
end $$;
-- Each edition number is used once.
create unique index if not exists spotlight_events_edition on spotlight_events (edition) where edition is not null;
-- Editions celebrate a craft, not a platform.
alter table spotlight_events alter column platform drop not null;

-- ---------------------------------------------------------------------------
-- A featured creator in an edition: their craft, a short intro and one video.
-- ---------------------------------------------------------------------------
alter table spotlight_awards alter column platform drop not null;
alter table spotlight_awards add column if not exists specialisation text;
alter table spotlight_awards add column if not exists intro text;
alter table spotlight_awards add column if not exists video_id uuid references profile_videos on delete set null;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'spotlight_awards_edition_text_check') then
    alter table spotlight_awards add constraint spotlight_awards_edition_text_check check (
      (specialisation is null or char_length(specialisation) <= 60)
      and (intro is null or char_length(intro) <= 400)
    );
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- New activity: Spotlight page visits, video plays and Connect taps from the page.
-- ---------------------------------------------------------------------------
alter table spotlight_activity drop constraint if exists spotlight_activity_kind_check;
alter table spotlight_activity add constraint spotlight_activity_kind_check check (kind in
  ('view', 'profile_click', 'card_download', 'email_click', 'page_view', 'video_play', 'connect'));

drop policy if exists spotlight_activity_insert on spotlight_activity;
create policy spotlight_activity_insert on spotlight_activity for insert to authenticated
  with check (user_id = (select auth.uid()) and kind in ('view', 'profile_click', 'card_download', 'page_view', 'video_play', 'connect'));

-- ---------------------------------------------------------------------------
-- The 10 Dec Spotlight becomes Edition 001 (kept as it is, only numbered, so it
-- shows in the archive). Runs once: skipped when an Edition 001 already exists.
-- ---------------------------------------------------------------------------
update spotlight_events set edition = 1
where id = (select id from spotlight_events where status = 'published' and edition is null order by published_at limit 1)
  and not exists (select 1 from spotlight_events where edition = 1);
