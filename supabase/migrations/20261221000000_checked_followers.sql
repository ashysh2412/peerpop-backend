-- SQL 39: Verified / Unverified follower numbers (21 Dec 2026).
-- Members type their own Instagram numbers, so Peerpop checks them by hand. When the admin checks
-- a number (Admin → Check followers), the account gets checked_at and shows "Verified". Every
-- other self-typed number shows "Unverified". If the member later changes the number or the
-- account, the tick goes away by itself until it is checked again.
-- Additive and safe: one new column, the same guard with two extra rules, and one new column at
-- the END of two views (every existing column stays the same).

alter table platform_accounts add column if not exists checked_at timestamptz;

create or replace function guard_platform_accounts() returns trigger
language plpgsql as $$
begin
  if not is_client_role() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.source <> 'self_reported'
       or new.external_id is not null
       or new.ownership_verified_at is not null
       or new.verification_code is not null
       or new.last_fetch_at is not null
       or new.last_fetch_error is not null
       or new.checked_at is not null then
      raise exception 'only the server can set verification fields'
        using errcode = '42501';
    end if;
  else
    if old.source <> 'self_reported' then
      raise exception 'verified accounts can only be changed by the server'
        using errcode = '42501';
    end if;
    if new.user_id is distinct from old.user_id
       or new.platform is distinct from old.platform
       or new.source is distinct from old.source
       or new.external_id is distinct from old.external_id
       or new.ownership_verified_at is distinct from old.ownership_verified_at
       or new.verification_code is distinct from old.verification_code
       or new.last_fetch_at is distinct from old.last_fetch_at
       or new.last_fetch_error is distinct from old.last_fetch_error
       or new.checked_at is distinct from old.checked_at then
      raise exception 'only the server can change verification fields'
        using errcode = '42501';
    end if;
    -- A new number or a different account needs checking again.
    if new.self_followers is distinct from old.self_followers
       or new.handle is distinct from old.handle
       or new.url is distinct from old.url then
      new.checked_at := null;
    end if;
  end if;

  if new.self_followers is distinct from (case when tg_op = 'UPDATE' then old.self_followers end)
     or new.self_avg_views is distinct from (case when tg_op = 'UPDATE' then old.self_avg_views end) then
    new.self_updated_at := now();
  end if;
  return new;
end $$;

-- Same view as before (20261022060000_private_profiles.sql) plus checked_at at the end.
create or replace view public_platform_accounts as
  select pa.id, pa.user_id, pa.platform, pa.handle, pa.url, pa.source,
         pa.ownership_verified_at, pa.self_followers, pa.self_avg_views,
         pa.self_updated_at, pa.last_fetch_at,
         pa.checked_at
  from platform_accounts pa
  join creator_profiles cp on cp.user_id = pa.user_id
  where cp.is_listed
    and not is_blocked_between(cp.user_id, auth.uid())
    and can_see_work(cp.user_id);

-- Same view as SQL 38 (20261218100000_active_this_week.sql) plus followers_checked at the end:
-- true when the number shown on the card is from YouTube's own count or was checked by Peerpop.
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
         coalesce(audience.checked, false) as followers_checked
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
