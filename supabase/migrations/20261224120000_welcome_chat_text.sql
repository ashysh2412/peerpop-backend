-- SQL 43: the database welcome chat (sent the moment a member signs up) now uses the NEW 24 Dec text
-- ("Welcome to Peerpop, <name>! 👋 ... Get Started: www.peerpop.in/start ... Ek reel. Do audience.").
-- Until now this database step still sent the old 9 Dec "Let's find your first collab partner" chat,
-- and because it runs first, the website's new chat was skipped.
-- Safe: replaces one function only. Sends nothing now, changes no messages, deletes nothing.
-- Still never sends twice: skips anyone the Peerpop account already messaged. Safe to run more than once.
-- Keep the text in step with welcomeText() in lib/collabs/ask-text.ts.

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
    first_name := nullif(split_part(trim(coalesce(new.display_name, '')), ' ', 1), '');
    insert into messages (sender_id, recipient_id, body) values (official, new.user_id,
      'Welcome to Peerpop' || coalesce(', ' || first_name, '') || '! 👋' || E'\n' || $w$You are now part of a growing community of creators.

• Meet and connect with other creators.
• Share your work and celebrate your achievements.
• Find brand deals and creative projects.
• Discover creator news and upcoming events.
• Learn from others and grow together.

No matter how many followers you have, you belong here.

Start building your network today.

Get Started: www.peerpop.in/start

Ek reel. Do audience.
Team Peerpop$w$);
  exception when others then
    -- Never block a sign-up; the website check and the nightly run still catch them.
    raise warning 'welcome chat not sent for %: %', new.user_id, sqlerrm;
  end;
  return new;
end $$;

revoke execute on function send_welcome_chat() from public, anon, authenticated;

-- Read-only: how many real members got the OLD welcome chat after the new one was approved (24 Dec 12:01 PM IST).
-- Nobody gets a second chat; this only counts.
select count(*) as old_welcome_since_noon_24_dec
from messages m
where m.sender_id = (select user_id from official_accounts order by created_at limit 1)
  and m.body like '%Let''s find your first collab partner.%'
  and m.created_at >= '2026-12-24 06:31:00+00';
