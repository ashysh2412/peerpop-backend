-- SQL 27: the Peerpop welcome chat is sent BY THE DATABASE the moment a member's profile is made.
-- Nothing depends on a page loading or a timer, so nobody can be missed.
-- Safe: it only adds a chat, never twice, and if anything goes wrong the sign-up still works.
-- Keep the text in step with WELCOME_COLLAB_TEXT in lib/collabs/ask-text.ts.

create or replace function send_welcome_chat() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  official uuid;
  first_name text;
begin
  begin
    select user_id into official from official_accounts order by created_at limit 1;
    if official is null or official = new.user_id then return new; end if;
    if exists (select 1 from messages where sender_id = official and recipient_id = new.user_id) then return new; end if;
    first_name := coalesce(nullif(split_part(trim(coalesce(new.display_name, '')), ' ', 1), ''), 'there');
    insert into messages (sender_id, recipient_id, body) values (official, new.user_id,
      'Hi ' || first_name || ', welcome to Peerpop! Let''s find your first collab partner.' || E'\n\n' ||
      '1. Tap this link: www.peerpop.in/collabs/new' || E'\n' ||
      '2. Choose the kind of partner you want' || E'\n' ||
      '3. Creators who match will reply "I''m in"' || E'\n\n' ||
      '– Team Peerpop' || E'\n' ||
      'Ek reel. Do audience.');
  exception when others then
    -- Never block a sign-up; the Home check and the twice-daily run still catch them.
    raise warning 'welcome chat not sent for %: %', new.user_id, sqlerrm;
  end;
  return new;
end $$;

revoke execute on function send_welcome_chat() from public, anon, authenticated;

drop trigger if exists welcome_chat_on_profile on creator_profiles;
create trigger welcome_chat_on_profile
  after insert on creator_profiles
  for each row execute function send_welcome_chat();

-- One-time catch-up: anyone who joined in the last 7 days and still has no Peerpop chat gets it now.
insert into messages (sender_id, recipient_id, body)
select o.user_id, p.user_id,
  'Hi ' || coalesce(nullif(split_part(trim(coalesce(p.display_name, '')), ' ', 1), ''), 'there') || ', welcome to Peerpop! Let''s find your first collab partner.' || E'\n\n' ||
  '1. Tap this link: www.peerpop.in/collabs/new' || E'\n' ||
  '2. Choose the kind of partner you want' || E'\n' ||
  '3. Creators who match will reply "I''m in"' || E'\n\n' ||
  '– Team Peerpop' || E'\n' ||
  'Ek reel. Do audience.'
from creator_profiles p
cross join (select user_id from official_accounts order by created_at limit 1) o
where p.created_at > now() - interval '7 days'
  and p.user_id <> o.user_id
  and not exists (select 1 from messages m where m.sender_id = o.user_id and m.recipient_id = p.user_id)
  and not exists (select 1 from blocks b where (b.blocker_id = o.user_id and b.blocked_id = p.user_id) or (b.blocker_id = p.user_id and b.blocked_id = o.user_id));
