-- Tests for SQL 27: a new profile gets the Peerpop welcome chat from the database, once, and sign-up never fails.
\set W '''3e3e3e3e-0000-0000-0000-000000000000'''
insert into auth.users (id) values (:W);
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"3e3e3e3e-0000-0000-0000-000000000000"}', false);
insert into creator_profiles (user_id, handle, display_name) values (:W, 'wel_w', 'Yashika Malhar');
reset role;
select t.check((select count(*) from messages m join official_accounts o on o.user_id = m.sender_id where m.recipient_id = :W) = 1, 'new member gets exactly one welcome chat');
select t.check((select body from messages where recipient_id = :W) like 'Hi Yashika, welcome to Peerpop!%www.peerpop.in/collabs/new%', 'welcome uses first name and the collab link');
-- If sending fails, the profile is still made.
alter table messages add constraint t_no_msgs check (false) not valid;
insert into auth.users (id) values ('5e5e5e5e-0000-0000-0000-000000000000');
insert into creator_profiles (user_id, handle, display_name) values ('5e5e5e5e-0000-0000-0000-000000000000', 'wel_y', 'Y');
select t.check(exists (select 1 from creator_profiles where handle = 'wel_y'), 'sign-up still works if the chat cannot be sent');
alter table messages drop constraint t_no_msgs;
\echo 'welcome on signup tests: all checks passed'
