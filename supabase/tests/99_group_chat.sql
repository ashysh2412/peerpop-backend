-- Tests for group chat (SQL 45): members chat together, outsiders can't, and group-mates can message one-to-one.
\set A '''a4c4a4c4-0000-0000-0000-000000000000'''
\set B '''b4c4b4c4-0000-0000-0000-000000000000'''
\set C '''c9e9c9e9-0000-0000-0000-000000000000'''
insert into auth.users (id) values (:A), (:B), (:C);
insert into creator_profiles (user_id, handle, display_name, is_listed) values (:A, 'gc_a', 'A', true), (:B, 'gc_b', 'B', true), (:C, 'gc_c', 'C', true);

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"a4c4a4c4-0000-0000-0000-000000000000"}', false);
insert into groups (slug, name, join_type, created_by) values ('gc-open', 'Open chat group', 'open', :A);
insert into group_messages (group_id, sender_id, body) values ((select id from groups where slug = 'gc-open'), :A, 'Welcome all!');

select set_config('request.jwt.claims', '{"sub":"b4c4b4c4-0000-0000-0000-000000000000"}', false);
select t.check((select count(*) from group_messages) = 0, 'non-members cannot read the group chat');
select t.expect_error($$insert into group_messages (group_id, sender_id, body) values ((select id from groups where slug = 'gc-open'), 'b4c4b4c4-0000-0000-0000-000000000000', 'hi')$$,
  'non-members cannot write in the group chat');
select t.expect_error($$insert into messages (sender_id, recipient_id, body) values ('b4c4b4c4-0000-0000-0000-000000000000', 'a4c4a4c4-0000-0000-0000-000000000000', 'hi')$$,
  'no one-to-one message before sharing a group or connecting');
insert into group_members (group_id, user_id) values ((select id from groups where slug = 'gc-open'), :B);
select t.check((select count(*) from group_messages) = 1, 'after joining, members see the chat history');
select t.check((select unread from get_group_chats()) = 0, 'messages from before you joined are not unread');
insert into group_messages (group_id, sender_id, body) values ((select id from groups where slug = 'gc-open'), :B, 'Hi everyone');
select t.expect_error($$insert into group_messages (group_id, sender_id, body) values ((select id from groups where slug = 'gc-open'), 'a4c4a4c4-0000-0000-0000-000000000000', 'fake')$$,
  'cannot post as someone else');
insert into messages (sender_id, recipient_id, body) values (:B, :A, 'Saw you in the group, collab?');
select t.check((select count(*) from messages where sender_id = :B) = 1, 'group-mates can message one-to-one without connecting');

select set_config('request.jwt.claims', '{"sub":"a4c4a4c4-0000-0000-0000-000000000000"}', false);
select t.check((select unread from get_group_chats()) = 1, 'the other member sees 1 unread');
select mark_group_chat_read((select id from groups where slug = 'gc-open'));
select t.check((select unread from get_group_chats()) = 0, 'opening the chat clears unread');
-- The admin can remove a member's message any time; a member can't remove someone else's.
select t.check(delete_group_message((select id from group_messages where sender_id = :B)), 'group admin can delete any message');
select t.check((select deleted_at is not null from group_messages where sender_id = :B), 'deleted message is marked');

-- Blocks still win over a shared group.
reset role;
insert into blocks (blocker_id, blocked_id) values (:A, :B);
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"b4c4b4c4-0000-0000-0000-000000000000"}', false);
select t.expect_error($$insert into messages (sender_id, recipient_id, body) values ('b4c4b4c4-0000-0000-0000-000000000000', 'a4c4a4c4-0000-0000-0000-000000000000', 'again')$$,
  'a block stops group-mate messages');
select t.check(not delete_group_message((select id from group_messages where sender_id = :A)), 'a member cannot delete someone else''s message');

-- Leaving the group ends one-to-one messages with people you aren't connected to.
reset role;
delete from blocks where blocker_id = :A;
delete from group_members where user_id = :B;
set role authenticated;
select t.expect_error($$insert into messages (sender_id, recipient_id, body) values ('b4c4b4c4-0000-0000-0000-000000000000', 'a4c4a4c4-0000-0000-0000-000000000000', 'still there?')$$,
  'after leaving, group-mate messages stop');
reset role;
\echo 'group chat tests: all checks passed'
