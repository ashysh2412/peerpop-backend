-- SQL 38: "Active this week" (18 Dec 2026).
-- Creators who did something real on Peerpop in the last 7 days go first on Find creators and in
-- Your collab Jodi, and get a small "Active this week" tag, so new asks go to people who answer.
-- Only actions count: a chat sent, a connect request sent or answered, an "I'm in" sent or
-- answered, a collab or post shared, a like, a comment, or visiting a profile. Opening the app
-- alone doesn't. The Peerpop account never counts. Nobody is ever marked inactive: no tag only
-- means we haven't seen an action this week.
-- Additive and safe: one new view (not readable by members), and one new column at the END of
-- creator_search_rows. Every existing column stays the same.

create or replace view creator_active_week as
  select a.user_id
  from (
    select sender_id as user_id from messages where created_at > now() - interval '7 days'
    union select from_user from connections where created_at > now() - interval '7 days'
    union select to_user from connections where responded_at > now() - interval '7 days'
    union select user_id from collab_interests where created_at > now() - interval '7 days'
    union select p.author_id from collab_interests i join collab_posts p on p.id = i.post_id
          where i.responded_at > now() - interval '7 days'
    union select author_id from collab_posts where created_at > now() - interval '7 days'
    union select author_id from posts where created_at > now() - interval '7 days'
    union select author_id from post_comments where created_at > now() - interval '7 days'
    union select user_id from post_likes where created_at > now() - interval '7 days'
    union select viewer_id from profile_visits where viewed_at > now() - interval '7 days'
  ) a
  where a.user_id is not null
    and not exists (select 1 from official_accounts o where o.user_id = a.user_id);

-- Members and visitors can't read the list itself; they only see the yes/no column below.
revoke all on creator_active_week from anon, authenticated;

-- Same view as before (20261020000000_creator_search.sql) plus active_week at the end.
create or replace view creator_search_rows as
  select cp.user_id, cp.handle, cp.display_name, cp.photo_path, cp.city_slug,
         cp.niches, cp.skills, cp.languages, cp.open_to_collab, cp.created_at,
         audience.followers as max_followers,
         coalesce(audience.verified, false) as max_followers_verified,
         exists (
           select 1 from platform_accounts v
           where v.user_id = cp.user_id and v.source = 'verified' and v.ownership_verified_at is not null
         ) as has_verified,
         views.avg_views,
         coalesce(views.verified, false) as avg_views_verified,
         cp.user_id in (select w.user_id from creator_active_week w) as active_week
  from creator_profiles cp
  left join lateral (
    select n.followers, n.verified
    from (
      select case when pa.source = 'verified' then s.followers else pa.self_followers end as followers,
             pa.source = 'verified' as verified
      from platform_accounts pa
      left join account_stats s on s.account_id = pa.id
      where pa.user_id = cp.user_id
    ) n
    where n.followers is not null
    order by n.followers desc, n.verified desc
    limit 1
  ) audience on true
  left join lateral (
    -- A verified YouTube average wins; otherwise the self-reported one.
    select n.avg_views, n.verified
    from (
      select case when pa.source = 'verified' then s.avg_views_last10 else pa.self_avg_views end as avg_views,
             pa.source = 'verified' as verified,
             pa.platform
      from platform_accounts pa
      left join account_stats s on s.account_id = pa.id
      where pa.user_id = cp.user_id
    ) n
    where n.avg_views is not null
    order by (n.platform = 'youtube' and n.verified) desc, n.avg_views desc
    limit 1
  ) views on true
  where cp.is_listed
    and not is_blocked_between(cp.user_id, auth.uid());

grant select on creator_search_rows to anon, authenticated;
