-- Tests for SQL 30: brand / agency accounts are kept apart from creators.
\set C '''0c0c0c0c-0000-0000-0000-000000000000'''
\set O '''0b0b0b0b-0000-0000-0000-000000000000'''
\set X '''0a0a0a0a-0000-0000-0000-000000000000'''
insert into auth.users (id, email) values (:C, 'org_c@x.in'), (:O, 'org_o@x.in'), (:X, 'org_x@x.in');

set role authenticated;
-- A creator still signs up and posts as before.
select set_config('request.jwt.claims', '{"sub":"0c0c0c0c-0000-0000-0000-000000000000"}', false);
insert into creator_profiles (user_id, handle, display_name) values (:C, 'org_creator', 'Creator');
insert into posts (author_id, body) values (:C, 'still works');
select t.check(not is_organisation(:C), 'a creator is not an organisation');
select t.expect_error($$insert into organisation_profiles (user_id, org_type, org_name, contact_name, industry, city_slug, website_url)
  values ('0c0c0c0c-0000-0000-0000-000000000000', 'brand', 'Acme', 'Riya', 'food', 'pune', 'https://acme.in')$$, 'a creator cannot also become a brand');

-- A brand registers.
select set_config('request.jwt.claims', '{"sub":"0b0b0b0b-0000-0000-0000-000000000000"}', false);
select t.expect_error($$insert into organisation_profiles (user_id, org_type, org_name, contact_name, industry, city_slug)
  values ('0b0b0b0b-0000-0000-0000-000000000000', 'brand', 'Acme', 'Riya', 'food', 'pune')$$, 'website or Instagram is required');
select t.expect_error($$insert into organisation_profiles (user_id, org_type, org_name, contact_name, industry, city_slug, instagram_handle)
  values ('0a0a0a0a-0000-0000-0000-000000000000', 'brand', 'Acme', 'Riya', 'food', 'pune', 'acme')$$, 'cannot register someone else');
insert into organisation_profiles (user_id, org_type, org_name, contact_name, industry, city_slug, instagram_handle)
  values (:O, 'brand', 'Acme', 'Riya', 'food', 'pune', 'acme.in');
select t.check(is_organisation(:O), 'the brand is an organisation');
update organisation_profiles set org_name = 'Acme Foods' where user_id = :O;
select t.check((select org_name from organisation_profiles where user_id = :O) = 'Acme Foods', 'a brand can edit its name');
select t.expect_error($$update organisation_profiles set org_type = 'agency' where user_id = '0b0b0b0b-0000-0000-0000-000000000000'$$, 'a brand cannot switch itself to agency');
select t.expect_error($$insert into creator_profiles (user_id, handle, display_name) values ('0b0b0b0b-0000-0000-0000-000000000000', 'org_brand', 'Acme')$$, 'a brand cannot make a creator profile');
select t.expect_error($$insert into posts (author_id, body) values ('0b0b0b0b-0000-0000-0000-000000000000', 'buy now')$$, 'a brand cannot post');
select t.expect_error($$insert into connections (from_user, to_user) values ('0b0b0b0b-0000-0000-0000-000000000000', '0c0c0c0c-0000-0000-0000-000000000000')$$, 'a brand cannot send connect requests');
select t.expect_error($$select count(*) from organisation_signup_events$$, 'sign-up analytics are server-only');
select t.expect_error($$select count(*) from organisation_visits$$, 'visit analytics are server-only');

-- Nobody else can see a brand's row.
select set_config('request.jwt.claims', '{"sub":"0c0c0c0c-0000-0000-0000-000000000000"}', false);
select t.check((select count(*) from organisation_profiles) = 0, 'a creator cannot see brand rows');
reset role;
set role anon;
select t.expect_error($$select count(*) from organisation_profiles$$, 'visitors cannot read brand rows');
reset role;

-- Even server code (secret key) can't give a brand a creator profile.
select t.expect_error($$insert into creator_profiles (user_id, handle, display_name) values ('0b0b0b0b-0000-0000-0000-000000000000', 'org_brand2', 'Acme')$$, 'the server cannot give a brand a creator profile');
\echo 'organisation tests: all checks passed'
