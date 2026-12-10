-- Peerpop Spotlight: awards, pinned post guard, one-time bells.
\set A '''f8f8f8f8-0000-0000-0000-000000000001'''
\set B '''f8f8f8f8-0000-0000-0000-000000000002'''
\set O '''f8f8f8f8-0000-0000-0000-000000000003'''
\set E '''f8f8f8f8-0000-0000-0000-0000000000e1'''
reset role;
insert into auth.users (id) values (:A), (:B), (:O);
insert into creator_profiles (user_id, handle, display_name, is_listed) values
  (:A, 'sp_a', 'A', true), (:B, 'sp_b', 'B', true), (:O, 'sp_o', 'Peerpop', true);
insert into official_accounts (user_id) values (:O) on conflict do nothing;
insert into spotlight_events (id, title, category, platform) values (:E, 'Top IG', 'Instagram Creators', 'instagram');
insert into spotlight_awards (event_id, user_id, platform, follower_count) values (:E, :A, 'instagram', 1000);
select t.expect_error($$insert into spotlight_awards (event_id, user_id, platform) values ('f8f8f8f8-0000-0000-0000-0000000000e1', 'f8f8f8f8-0000-0000-0000-000000000001', 'instagram')$$, 'one badge per creator per Spotlight');

-- Drafts stay hidden from members.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"f8f8f8f8-0000-0000-0000-000000000002"}', false);
select t.check((select count(*) from spotlight_awards) = 0, 'draft awards are hidden');
select t.expect_error($$insert into spotlight_awards (event_id, user_id, platform) values ('f8f8f8f8-0000-0000-0000-0000000000e1', 'f8f8f8f8-0000-0000-0000-000000000002', 'instagram')$$, 'members cannot give themselves a badge');
-- Members can't pin their own posts.
insert into posts (author_id, body, pinned_until, spotlight_event_id) values (:B, 'mine', now() + interval '7 days', :E);
select t.check((select pinned_until is null and spotlight_event_id is null from posts where author_id = :B), 'members cannot pin or brand their posts');

-- Publish.
reset role;
insert into posts (author_id, body, spotlight_event_id, pinned_until) values (:O, 'Spotlight', :E, now() + interval '7 days');
select t.expect_error($$insert into posts (author_id, body, spotlight_event_id) values ('f8f8f8f8-0000-0000-0000-000000000003', 'again', 'f8f8f8f8-0000-0000-0000-0000000000e1')$$, 'one feed post per Spotlight');
update spotlight_events set status = 'published', published_at = now(), post_id = (select id from posts where spotlight_event_id = :E) where id = :E;
select spotlight_notify(:E);
select spotlight_notify(:E);
select t.check((select count(*) from notifications where kind = 'spotlight_award' and user_id = :A) = 1, 'featured creator gets one bell, even on retry');
select t.check((select count(*) from notifications where kind = 'spotlight_live' and user_id = :B) = 1, 'others get one bell, even on retry');
select t.check((select count(*) from notifications where kind like 'spotlight%' and user_id = :O) = 0, 'the Peerpop account gets no bell');
select t.check((select count(*) from notifications where kind = 'spotlight_live' and user_id = :A) = 0, 'featured creator gets only their own bell');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"f8f8f8f8-0000-0000-0000-000000000002"}', false);
select t.check((select count(*) from spotlight_awards) = 1, 'published awards are public');
select t.expect_error($$select spotlight_notify('f8f8f8f8-0000-0000-0000-0000000000e1')$$, 'members cannot send Spotlight bells');
insert into spotlight_activity (event_id, user_id, kind) values (:E, :B, 'view');
select t.expect_error($$insert into spotlight_activity (event_id, user_id, kind) values ('f8f8f8f8-0000-0000-0000-0000000000e1', 'f8f8f8f8-0000-0000-0000-000000000001', 'view')$$, 'activity only as yourself');
select t.expect_error($$insert into spotlight_activity (event_id, user_id, kind) values ('f8f8f8f8-0000-0000-0000-0000000000e1', 'f8f8f8f8-0000-0000-0000-000000000002', 'email_click')$$, 'members cannot fake email clicks');
reset role;
update spotlight_awards set status = 'revoked' where user_id = :A;
set role authenticated;
select t.check((select count(*) from spotlight_awards) = 0, 'revoked badges disappear');
reset role;
\echo 'spotlight tests: all checks passed'
set role service_role;
select t.check(spotlight_notify('f8f8f8f8-0000-0000-0000-0000000000e1') = 0, 'the server can run the Spotlight bells');
reset role;
