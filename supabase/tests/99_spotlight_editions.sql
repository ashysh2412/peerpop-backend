-- Peerpop Spotlight weekly editions (SQL 34). Runs after 99_spotlight.sql, whose published
-- Spotlight stands in for the 10 Dec one.
\set A '''f8f8f8f8-0000-0000-0000-000000000001'''
\set B '''f8f8f8f8-0000-0000-0000-000000000002'''
\set E '''f8f8f8f8-0000-0000-0000-0000000000e1'''
\set E2 '''f8f8f8f8-0000-0000-0000-0000000000e2'''
reset role;
-- Running SQL 34 again (as on the live site, where 10 Dec is already published) numbers it Edition 001, once.
\i supabase/migrations/20261217000000_spotlight_editions.sql
\i supabase/migrations/20261217000000_spotlight_editions.sql
select t.check((select edition = 1 and kind = 'audience' and status = 'published' from spotlight_events where id = :E), 'the 10 Dec Spotlight becomes Edition 001, unchanged otherwise');
select t.check((select count(*) from spotlight_events where edition = 1) = 1, 'only one Edition 001');

-- A weekly edition: no platform, no counts, a craft line, an intro and a video.
insert into profile_videos (user_id, platform, url, external_id, position) values (:B, 'instagram', 'https://www.instagram.com/reel/x/', 'x', 1);
insert into spotlight_events (id, kind, edition, title, category, tagline) values (:E2, 'edition', 2, 'Peerpop Spotlight', 'Video Editors', 'The people behind the frames.');
insert into spotlight_awards (event_id, user_id, specialisation, intro, video_id)
  values (:E2, :B, 'Video Editor', 'Cuts stories.', (select id from profile_videos where user_id = :B));
select t.expect_error($$insert into spotlight_events (kind, edition, title, category) values ('edition', 2, 'Peerpop Spotlight', 'Again')$$, 'each edition number is used once');
select t.expect_error($$insert into spotlight_events (kind, title, category) values ('other', 'x', 'y')$$, 'only known kinds');

-- The draft edition is hidden from members.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"f8f8f8f8-0000-0000-0000-000000000001"}', false);
select t.check((select count(*) from spotlight_events where id = 'f8f8f8f8-0000-0000-0000-0000000000e2') = 0, 'draft edition is hidden');
-- Members log page visits, video plays and Connect taps, only as themselves, and can't fake email clicks.
insert into spotlight_activity (event_id, user_id, kind, target_user_id) values (:E, :A, 'page_view', null), (:E, :A, 'video_play', :B), (:E, :A, 'connect', :B);
select t.expect_error($$insert into spotlight_activity (event_id, user_id, kind) values ('f8f8f8f8-0000-0000-0000-0000000000e1', 'f8f8f8f8-0000-0000-0000-000000000002', 'page_view')$$, 'members log activity only as themselves');
select t.expect_error($$insert into spotlight_activity (event_id, user_id, kind) values ('f8f8f8f8-0000-0000-0000-0000000000e1', 'f8f8f8f8-0000-0000-0000-000000000001', 'email_click')$$, 'members cannot fake email clicks');

reset role;
-- A video deleted from the profile simply drops out of the edition.
delete from profile_videos where user_id = :B;
select t.check((select video_id is null from spotlight_awards where event_id = :E2), 'deleted video is unset, the award stays');
