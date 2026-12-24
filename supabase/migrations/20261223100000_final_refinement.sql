-- SQL 41: Final refinement (Peerpop as the professional network for creators).
-- Additive only: four new optional columns, one new list column, and two read functions
-- re-made with the new columns added at the end. No existing row, table name or route changes.
-- Every existing row keeps working: the new columns are empty (null / '{}') until a member fills them.

-- 1. Compensation on Brand Deals (brand_collabs) and Creative Projects (collab_posts).
--    Old listings stay null and show "Compensation not specified" (never guessed).
alter table brand_collabs add column if not exists pay_type text
  check (pay_type in ('paid', 'unpaid', 'barter', 'commission', 'negotiable'));
alter table brand_collabs add column if not exists pay_amount text
  check (pay_amount is null or char_length(pay_amount) between 1 and 60);
alter table collab_posts add column if not exists pay_type text
  check (pay_type in ('paid', 'unpaid', 'barter', 'commission', 'negotiable'));
alter table collab_posts add column if not exists pay_amount text
  check (pay_amount is null or char_length(pay_amount) between 1 and 60);

-- 2. Availability the creator picks on their profile (any of four). Starts empty for everyone:
--    the old open_to_collab flag was ticked by default, so it is NOT copied over.
alter table creator_profiles add column if not exists availability text[] not null default '{}'
  check (availability <@ array['networking', 'opportunities', 'collaborations', 'freelance']::text[]);

-- 3. Optional post type, picked inside the post box. Null = General update (all older posts).
alter table posts add column if not exists post_type text
  check (post_type in ('showcase', 'achievement', 'ask', 'experience', 'talent', 'general'));

-- 4. Open brand deals for creators, now with compensation. The return type grows, so the
--    function is dropped and made again (same name, same rules, same grants).
drop function if exists open_brand_collabs();
create function open_brand_collabs()
returns table (
  id uuid, org_id uuid, requirement text, city_slug text, niche text, followers text, closes_at timestamptz, created_at timestamptz,
  org_name text, org_type text, industry text, website_url text, instagram_handle text,
  interested bigint, i_am_in boolean, pay_type text, pay_amount text
)
language sql stable security definer set search_path = public as $$
  select b.id, b.org_id, b.requirement, b.city_slug, b.niche::text, b.followers, b.closes_at, b.created_at,
         o.org_name, o.org_type, o.industry, o.website_url, o.instagram_handle,
         (select count(*) from brand_collab_interests i where i.collab_id = b.id),
         exists (select 1 from brand_collab_interests i where i.collab_id = b.id and i.creator_id = (select auth.uid())),
         b.pay_type, b.pay_amount
  from brand_collabs b
  join organisation_profiles o on o.user_id = b.org_id
  where b.status = 'open' and b.closes_at > now()
  order by b.created_at desc
  limit 100;
$$;
revoke all on function open_brand_collabs() from public, anon;
grant execute on function open_brand_collabs() to authenticated;

-- 5. Creator search rows: same as SQL 39, plus availability at the end.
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
         cp.user_id in (select w.user_id from creator_active_week w) as active_week,
         coalesce(audience.checked, false) as followers_checked,
         cp.availability
  from creator_profiles cp
  left join lateral (
    select n.followers, n.verified, n.checked
    from (
      select case when pa.source = 'verified' then s.followers else pa.self_followers end as followers,
             pa.source = 'verified' as verified,
             (pa.source = 'verified' or pa.checked_at is not null) as checked
      from platform_accounts pa
      left join account_stats s on s.account_id = pa.id
      where pa.user_id = cp.user_id
    ) n
    where n.followers is not null
    order by n.followers desc, n.verified desc, n.checked desc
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
