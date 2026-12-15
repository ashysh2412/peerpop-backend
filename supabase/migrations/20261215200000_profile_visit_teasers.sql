-- SQL 32: blurred "Who viewed your profile" rows for creators whose profile isn't complete yet.
-- Additive only: one new function, callable ONLY by the server (secret key), never from a browser.
-- The server turns each photo into a tiny blurred picture, so names, photos and links never reach the page.
-- Safe to run more than once. Needs SQL 31.

create or replace function profile_visit_teasers(target uuid)
returns table (viewer_type text, photo_path text, name_length integer, viewed_at timestamptz)
language sql stable security definer set search_path = public as $$
  select coalesce(o.org_type, 'creator'), p.photo_path, char_length(coalesce(p.display_name, o.org_name)), v.viewed_at
  from visible_profile_visits(target, now() - interval '30 days') v
  left join creator_profiles p on p.user_id = v.viewer_id
  left join organisation_profiles o on o.user_id = v.viewer_id
  order by v.viewed_at desc
  limit 5
$$;
revoke all on function profile_visit_teasers(uuid) from public, anon, authenticated;
grant execute on function profile_visit_teasers(uuid) to service_role;
