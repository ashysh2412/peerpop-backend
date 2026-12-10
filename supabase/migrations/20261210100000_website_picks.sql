-- SQL 28: creators hand-picked by the admin to show on the website's Find creators page.
-- Adds one new table. Deletes nothing, changes no existing rows, safe to run more than once.

create table if not exists website_picks (
  user_id uuid primary key references creator_profiles on delete cascade,
  created_at timestamptz not null default now()
);

alter table website_picks enable row level security;

-- Anyone may read the list (these creators are shown publicly anyway).
-- Only the admin page (server, secret key) adds or removes picks.
drop policy if exists website_picks_read on website_picks;
create policy website_picks_read on website_picks for select using (true);
grant select on website_picks to anon, authenticated;
