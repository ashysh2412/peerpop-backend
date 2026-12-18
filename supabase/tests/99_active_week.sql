-- SQL 38: "Active this week" comes only from real actions in the last 7 days; members can't read the list.
\set A '''a8a8a8a8-0000-0000-0000-000000000000'''
\set B '''b8b8b8b8-0000-0000-0000-000000000000'''
\set C '''c8c8c8c8-0000-0000-0000-000000000000'''
insert into auth.users (id) values (:A), (:B), (:C);
insert into creator_profiles (user_id, handle, display_name, is_listed) values
  (:A, 'active_a', 'A', true), (:B, 'active_b', 'B', true), (:C, 'active_c', 'C', true);
-- A sent a request today; B answered it today; C last did something 10 days ago.
insert into connections (from_user, to_user, status, created_at, responded_at) values
  (:A, :B, 'accepted', now(), now()),
  (:C, :A, 'pending', now() - interval '10 days', null);

set role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', :A)::text, false);
select t.check((select active_week from creator_search_rows where handle = 'active_a'), 'sending a request counts');
select t.check((select active_week from creator_search_rows where handle = 'active_b'), 'answering a request counts');
select t.check((select not active_week from creator_search_rows where handle = 'active_c'), 'older than 7 days does not count');
do $$ begin
  perform 1 from creator_active_week;
  raise exception 'members must not read creator_active_week';
exception when insufficient_privilege then null;
end $$;
reset role;
select 'active this week tests: all checks passed';
