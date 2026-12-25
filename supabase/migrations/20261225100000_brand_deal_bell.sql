-- SQL 44: Bell alert when a brand posts a new brand deal (25 Dec 2026).
-- Creators who fit the deal get one bell: "<Brand> posted a brand deal that fits you".
-- Fit = same city (when the brand picked one), same niche (when picked), followers in the range
-- (when picked). A deal open to everyone ("Anywhere", "Any niche", "Any size") reaches every creator.
-- At most one brand-deal bell per creator per 24 hours, so nobody's bell fills up.
-- Safe and additive: it adds one bell kind and one trigger. No member data is changed.

-- 1. Allow the new bell kind (same list as before, plus brand_deal).
alter table notifications drop constraint if exists notifications_kind_check;
alter table notifications add constraint notifications_kind_check check (kind in
  ('connection_request','connection_accepted','collab_interest','collab_accepted','post_like','post_comment','collab_new',
   'group_request','group_accepted','new_member','spotlight_award','spotlight_live','profile_view','brand_deal'));

-- 2. Ring the bell for creators who fit a new brand deal. Brands aren't creator profiles, so the bell
-- has no person on it (actor_id is empty); entity_id is the brand deal, which names the brand.
create or replace function notify_on_brand_collab() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status <> 'open' then
    return null;
  end if;
  insert into notifications (user_id, kind, actor_id, entity_id)
  select p.user_id, 'brand_deal', null, new.id
  from creator_profiles p
  left join lateral (
    select max(case when pa.source = 'verified' then s.followers else pa.self_followers end) as followers
    from platform_accounts pa left join account_stats s on s.account_id = pa.id
    where pa.user_id = p.user_id
  ) f on true
  where p.is_listed
    and p.user_id <> new.org_id
    and not exists (select 1 from official_accounts o where o.user_id = p.user_id)
    and (new.city_slug is null or p.city_slug = new.city_slug)
    and (new.niche is null or new.niche = any (p.niches))
    and case new.followers
      when '0_1k' then f.followers >= 1 and f.followers < 1000
      when '1k_5k' then f.followers >= 1000 and f.followers < 5000
      when '5k_10k' then f.followers >= 5000 and f.followers < 10000
      when '10k_25k' then f.followers >= 10000 and f.followers < 25000
      when '25k_50k' then f.followers >= 25000 and f.followers < 50000
      when '50k_1l' then f.followers >= 50000 and f.followers < 100000
      when '1l_5l' then f.followers >= 100000 and f.followers < 500000
      when '5l_plus' then f.followers >= 500000
      else true
    end
    and not exists (
      select 1 from notifications n
      where n.user_id = p.user_id and n.kind = 'brand_deal' and n.created_at > now() - interval '24 hours'
    )
  order by p.updated_at desc
  limit 5000;
  return null;
end $$;

drop trigger if exists brand_collabs_notify on brand_collabs;
create trigger brand_collabs_notify after insert on brand_collabs
  for each row execute function notify_on_brand_collab();
