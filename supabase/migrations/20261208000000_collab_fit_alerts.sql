-- Collab bell alerts go only to creators who FIT what the poster asked for.
-- Safe to run more than once: it only replaces one function. No table changes.
--
-- New-style collabs (with a collab type): the bell goes to listed creators who
--   * are in the chosen city (when the poster picked one, not "Any city"),
--   * share one of the chosen niches (for "Need a helper": have one of the skills asked for),
--   * have a follower count in the chosen range ("Similar to mine" = within 3x of the poster),
-- and who have not had a collab bell in the last 24 hours (at most one a day each).
-- Old free-text collabs keep the old rule (same city or a needed skill).
-- Kept in step with lib/collabs/fit.ts, which shows the "Fits you" tag on screen.
create or replace function notify_on_collab_post() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  author_followers bigint;
begin
  if new.collab_type is null then
    insert into notifications (user_id, kind, actor_id, entity_id)
    select p.user_id, 'collab_new', new.author_id, new.id
    from creator_profiles p
    where p.is_listed
      and p.user_id <> new.author_id
      and (p.skills && new.roles_needed or (new.city_slug is not null and p.city_slug = new.city_slug))
      and not is_blocked_between(p.user_id, new.author_id)
    order by (p.skills && new.roles_needed) desc, p.updated_at desc
    limit 500;
    return null;
  end if;

  select max(case when pa.source = 'verified' then s.followers else pa.self_followers end)
    into author_followers
  from platform_accounts pa left join account_stats s on s.account_id = pa.id
  where pa.user_id = new.author_id;

  insert into notifications (user_id, kind, actor_id, entity_id)
  select p.user_id, 'collab_new', new.author_id, new.id
  from creator_profiles p
  left join lateral (
    select max(case when pa.source = 'verified' then s.followers else pa.self_followers end) as followers
    from platform_accounts pa left join account_stats s on s.account_id = pa.id
    where pa.user_id = p.user_id
  ) f on true
  where p.is_listed
    and p.user_id <> new.author_id
    and (new.city_slug is null or p.city_slug = new.city_slug)
    and (
      case when new.collab_type = 'helper' then
        cardinality(new.roles_needed) = 0 or p.skills && new.roles_needed
      else
        cardinality(p.niches) > 0
        and (cardinality(new.niches) = 0 or p.niches && new.niches)
        and case coalesce(new.partner_size, 'any')
          when 'any' then true
          when 'similar' then coalesce(f.followers, 0) > 0 and (author_followers is null or author_followers = 0
            or (f.followers * 3 >= author_followers and f.followers <= author_followers * 3))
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
      end
    )
    and not exists (
      select 1 from notifications n
      where n.user_id = p.user_id and n.kind = 'collab_new' and n.created_at > now() - interval '24 hours'
    )
    and not is_blocked_between(p.user_id, new.author_id)
  order by p.updated_at desc
  limit 300;
  return null;
end $$;
