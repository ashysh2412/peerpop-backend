-- SQL 37: Reel ideas. Every 3 days Peerpop posts one reel idea; creators make an Instagram reel with it
-- and can share their reel link on the idea's page. Each idea is emailed once to every creator who
-- hasn't turned "Reel ideas" emails off.
-- Additive only: two new tables, one log table, one new email setting (on by default), 10 starter
-- ideas waiting in the queue. Deletes nothing, changes no existing rows, safe to run more than once.

-- ---------------------------------------------------------------------------
-- The ideas. Queued ones (published_at is null) are only visible to the admin pages.
-- ---------------------------------------------------------------------------
create table if not exists reel_ideas (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 80),
  idea text not null check (char_length(idea) between 10 and 600),
  hook text not null default '' check (char_length(hook) <= 160),
  position int not null default 0,
  published_at timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists reel_ideas_published on reel_ideas (published_at desc) where published_at is not null;

alter table reel_ideas enable row level security;
drop policy if exists reel_ideas_read on reel_ideas;
create policy reel_ideas_read on reel_ideas for select to authenticated using (published_at is not null);
revoke insert, update, delete on reel_ideas from anon, authenticated;

-- ---------------------------------------------------------------------------
-- A creator's reel for an idea: one Instagram link each, which they can remove.
-- ---------------------------------------------------------------------------
create table if not exists reel_idea_entries (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references reel_ideas on delete cascade,
  user_id uuid not null references creator_profiles on delete cascade,
  reel_url text not null check (
    reel_url ~* '^https://(www\.)?instagram\.com/(reel|reels|p)/[A-Za-z0-9_-]+/?(\?[^ ]*)?$' and char_length(reel_url) <= 300
  ),
  created_at timestamptz not null default now(),
  unique (idea_id, user_id)
);
create index if not exists reel_idea_entries_idea on reel_idea_entries (idea_id, created_at desc);

alter table reel_idea_entries enable row level security;
drop policy if exists reel_idea_entries_read on reel_idea_entries;
create policy reel_idea_entries_read on reel_idea_entries for select to authenticated using (true);
drop policy if exists reel_idea_entries_add on reel_idea_entries;
create policy reel_idea_entries_add on reel_idea_entries for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from reel_ideas i where i.id = idea_id and i.published_at is not null)
  and not exists (select 1 from organisation_profiles o where o.user_id = (select auth.uid()))
);
drop policy if exists reel_idea_entries_remove on reel_idea_entries;
create policy reel_idea_entries_remove on reel_idea_entries for delete to authenticated using (user_id = (select auth.uid()));
revoke update on reel_idea_entries from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Who was emailed about which idea, so a re-run never emails anyone twice. Server only.
-- ---------------------------------------------------------------------------
create table if not exists reel_idea_emails (
  idea_id uuid not null references reel_ideas on delete cascade,
  user_id uuid not null references creator_profiles on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (idea_id, user_id)
);
alter table reel_idea_emails enable row level security;
revoke all on reel_idea_emails from anon, authenticated;

-- ---------------------------------------------------------------------------
-- "Reel ideas" email setting: on for everyone, one tap to turn off.
-- ---------------------------------------------------------------------------
alter table email_settings add column if not exists ideas boolean not null default true;

-- ---------------------------------------------------------------------------
-- 10 starter ideas, waiting in the queue (edit or delete them in Admin → Reel ideas).
-- ---------------------------------------------------------------------------
insert into reel_ideas (title, idea, hook, position)
select v.title, v.idea, v.hook, v.position
from (values
  ('Pehla post vs aaj', 'Apni sabse pehli post ya video ka ek clip dikhao, phir aaj ka. Beech mein ek line: kya seekha. Simple, honest, relatable.', 'Mera pehla reel vs aaj ka 😅', 1),
  ('Reel ke peeche ka sach', 'Apne best shot ka messy setup dikhao: phone kahan rakha, light kaise jugaad ki, kitne takes lage. Pehle setup, phir final shot.', 'Reel mein jo dikhta hai vs jo hota hai', 2),
  ('3 baatein jo koi nahi batata', 'Apne niche ki 3 sach baatein batao jo naye creators ko koi nahi batata. Har baat 1 line, har baat pe naya shot.', 'Creator banne se pehle ye 3 baatein jaan lo', 3),
  ('Mere shehar ki hidden jagah', 'Apne shehar ki ek kam-famous jagah apne style mein dikhao: khana, view, gaana, kuch bhi. End mein shehar ka naam.', 'Mere shehar ki woh jagah jo Google pe nahi milegi', 4),
  ('Creator life: expectation vs reality', 'Pehle dikhao log kya sochte hain creator ki life kaisi hai, phir asli din: edits, retakes, zero views wale din. Funny rakho, taunt nahi.', 'Log sochte hain creator ki life…', 5),
  ('30 second mein seekho', 'Apne niche ka ek chhota sa skill 30 second mein sikhao. Ek tip, saaf steps, end mein result.', '30 second mein ye seekh lo', 6),
  ('1 post, 99 photos', 'Apni gallery scroll karo: ek post ke liye kitni photos ya takes liye. End mein final post dikhao.', '1 post ke peeche 99 photos', 7),
  ('Ghar waalon ka reaction', 'Ghar mein kisi ko apni reel dikhao aur unka reaction record karo (unki permission se). Pyaar bhara, mazedaar.', 'Mummy ne meri reel dekhi aur…', 8),
  ('Ek reel, do creators', 'Peerpop pe dusre niche ka ek creator dhundo aur ek reel saath banao: har koi apna skill laaye. Collab post karo taaki dono ki audience dekhe.', 'Maine ek naye creator ke saath reel banayi', 9),
  ('Mera jawab, mere style mein', 'Kisi trend ya sawaal ka jawab apne niche ke style mein do: dancer dance se, cook khane se, editor edit se.', 'Iska jawab, mere style mein', 10)
) as v(title, idea, hook, position)
where not exists (select 1 from reel_ideas);
