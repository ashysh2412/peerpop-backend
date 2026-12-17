-- SQL 35: the admin's Shortlist (starred creators, e.g. for Spotlight or brand collabs).
-- Adds one new table. Deletes nothing, changes no existing rows, safe to run more than once.
-- Members can't read or change it: only the admin pages (server, secret key) use it.

create table if not exists admin_shortlist (
  user_id uuid primary key references creator_profiles on delete cascade,
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);

alter table admin_shortlist enable row level security;
-- No policies on purpose: with RLS on and no policy, signed-in members and visitors see nothing.
revoke all on admin_shortlist from anon, authenticated;
