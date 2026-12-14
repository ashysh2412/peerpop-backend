-- SQL 29: one-time "Your next collaboration is waiting!" email campaign (Group D).
-- Adds one new table and two read-only helper functions. Deletes nothing, changes no existing rows,
-- sends nothing. Safe to run more than once.

-- One row per creator per campaign: the unique key is what stops anyone getting the email twice.
-- The row id is also the private token in the email's button link (for click tracking).
create table if not exists campaign_sends (
  id uuid primary key default gen_random_uuid(),
  campaign text not null check (char_length(campaign) <= 60),
  user_id uuid not null references creator_profiles on delete cascade,
  email text not null,
  first_name text,
  missing text[] not null default '{}',
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed')),
  resend_id text,
  sent_at timestamptz,
  -- Latest Resend status we saw (delivered, opened, clicked, bounced, complained, ...).
  last_event text,
  checked_at timestamptz,
  clicked_at timestamptz,
  returned_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (campaign, user_id)
);
create index if not exists campaign_sends_resend on campaign_sends (resend_id);

-- Only the server (secret key) reads or writes it. Members can't see it.
alter table campaign_sends enable row level security;
revoke all on campaign_sends from anon, authenticated;

-- Who is in Group D right now: registered by p_cutoff, not the Peerpop account or the founder's
-- logins, has a profile, missing Instagram/YouTube, category or city (same rule as the Home pop-up),
-- and has NO genuine pending request waiting for them (same rules as the Group D list:
-- Jodi-suggested requests, requests from the Peerpop account and blocked pairs don't count;
-- collab requests count only on open collabs that haven't closed). Read-only.
create or replace function winback_d_candidates(p_cutoff timestamptz)
returns table (user_id uuid, email text, display_name text, missing text[], created_at timestamptz, emails_off boolean)
language sql stable security definer set search_path = public, auth as $$
  with excl as (
    select o.user_id as id from official_accounts o
    union select u.id from auth.users u where lower(u.email) like 'ashysh2412%'
  ),
  base as (
    select u.id, u.email, u.created_at, p.display_name,
      exists (select 1 from platform_accounts a where a.user_id = u.id and a.platform in ('instagram', 'youtube')
              and (coalesce(trim(a.url), '') <> '' or coalesce(trim(a.handle), '') <> '')) as has_link,
      cardinality(coalesce(p.niches, '{}')) > 0 as has_category,
      p.city_slug is not null as has_city
    from auth.users u
    join creator_profiles p on p.user_id = u.id
    where u.created_at <= p_cutoff
      and u.id not in (select id from excl)
      and coalesce(trim(u.email), '') <> ''
  )
  select b.id, b.email, b.display_name,
    array_remove(array[
      case when not b.has_link then 'link' end,
      case when not b.has_category then 'category' end,
      case when not b.has_city then 'city' end], null) as missing,
    b.created_at,
    coalesce((select not (s.messages and s.network and s.collabs and s.digest) from email_settings s where s.user_id = b.id), false) as emails_off
  from base b
  where not (b.has_link and b.has_category and b.has_city)
    and not exists (
      select 1 from connections c
      where c.to_user = b.id and c.status = 'pending'
        and c.from_user not in (select id from excl)
        and not exists (select 1 from blocks k where (k.blocker_id = c.from_user and k.blocked_id = c.to_user)
                                               or (k.blocker_id = c.to_user and k.blocked_id = c.from_user))
        and not exists (select 1 from jodi_suggestions j
                        where least(j.user_a, j.user_b) = least(c.from_user, c.to_user)
                          and greatest(j.user_a, j.user_b) = greatest(c.from_user, c.to_user)
                          and j.created_at <= c.created_at))
    and not exists (
      select 1 from collab_interests i join collab_posts cp on cp.id = i.post_id
      where cp.author_id = b.id and i.status = 'pending'
        and cp.status = 'open' and cp.closes_at > now()
        and i.user_id not in (select id from excl)
        and not exists (select 1 from blocks k where (k.blocker_id = i.user_id and k.blocked_id = cp.author_id)
                                               or (k.blocker_id = cp.author_id and k.blocked_id = i.user_id)));
$$;
revoke all on function winback_d_candidates(timestamptz) from public, anon, authenticated;
grant execute on function winback_d_candidates(timestamptz) to service_role;

-- For each emailed creator of a campaign: the first time they were seen on Peerpop after the email
-- (a login session or any action). Approximate for logins, since Supabase deletes old sessions. Read-only.
create or replace function campaign_returns(p_campaign text)
returns table (user_id uuid, first_seen timestamptz)
language sql stable security definer set search_path = public, auth as $$
  with s as (select cs.user_id, cs.sent_at from campaign_sends cs where cs.campaign = p_campaign and cs.status = 'sent'),
  ev as (
    select x.user_id as uid, greatest(x.created_at, x.updated_at) as at from auth.sessions x
    union all select u.id, u.last_sign_in_at from auth.users u
    union all select r.user_id::uuid, greatest(r.created_at, r.updated_at) from auth.refresh_tokens r where r.user_id ~ '^[0-9a-f-]{36}$'
    union all select from_user, created_at from connections
    union all select to_user, responded_at from connections
    union all select i.user_id, i.created_at from collab_interests i
    union all select author_id, created_at from collab_posts
    union all select author_id, created_at from posts
    union all select author_id, created_at from post_comments
    union all select l.user_id, l.created_at from post_likes l
    union all select sender_id, created_at from messages
  )
  select s.user_id, min(ev.at) from s join ev on ev.uid = s.user_id and ev.at > s.sent_at group by s.user_id;
$$;
revoke all on function campaign_returns(text) from public, anon, authenticated;
grant execute on function campaign_returns(text) to service_role;
