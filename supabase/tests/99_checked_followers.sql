-- SQL 39: Peerpop-checked follower numbers. Members can't tick themselves; editing clears the tick.
\set A '''a9a9a9a9-0000-0000-0000-000000000000'''
insert into auth.users (id) values (:A);
insert into creator_profiles (user_id, handle, display_name, is_listed) values (:A, 'checked_a', 'A', true);
insert into platform_accounts (user_id, platform, handle, self_followers, checked_at)
  values (:A, 'instagram', '@a', 5000, now());

set role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', :A)::text, false);
select t.check((select followers_checked from creator_search_rows where handle = 'checked_a'), 'checked number shows as verified');
select t.check((select checked_at is not null from public_platform_accounts where user_id = :A), 'public view has checked_at');
select t.expect_error($$update platform_accounts set checked_at = now() where platform = 'instagram'$$, 'member cannot set checked_at');
update platform_accounts set handle = '@a' where platform = 'instagram';
select t.check((select checked_at is not null from platform_accounts where user_id = :A), 'saving the same number keeps the tick');
update platform_accounts set self_followers = 900000 where platform = 'instagram';
select t.check((select checked_at is null from platform_accounts where user_id = :A), 'changing the number clears the tick');
select t.check((select not followers_checked from creator_search_rows where handle = 'checked_a'), 'changed number shows as unverified');
select t.expect_error($$insert into platform_accounts (user_id, platform, checked_at) values ('a9a9a9a9-0000-0000-0000-000000000000', 'youtube', now())$$, 'member cannot insert a ticked account');
reset role;
select 'checked followers tests: all checks passed';
