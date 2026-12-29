-- SQL 46: Brands and agencies get in first (Google or email code) and add their company details
-- later, when they go to post their first brand collab. Safe to run any time: it only relaxes rules
-- for new rows; every existing brand/agency already has its details.

-- 1. The company details may be empty until the brand adds them.
alter table organisation_profiles
  alter column org_type drop not null,
  alter column org_name drop not null,
  alter column contact_name drop not null,
  alter column industry drop not null,
  alter column city_slug drop not null;

-- Website or Instagram is still needed, once the details are added.
alter table organisation_profiles drop constraint if exists website_or_instagram;
alter table organisation_profiles add constraint website_or_instagram
  check (org_name is null or website_url is not null or instagram_handle is not null);

-- 2. Brand vs agency is picked once, with the details, and can't be changed after that.
create or replace function lock_org_type() returns trigger
language plpgsql set search_path = public as $$
begin
  if old.org_type is not null and new.org_type is distinct from old.org_type then
    raise exception 'Brand / Agency can''t be changed' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists organisation_type_locked on organisation_profiles;
create trigger organisation_type_locked before update of org_type on organisation_profiles
  for each row execute function lock_org_type();
grant update (org_type) on organisation_profiles to authenticated;

-- 3. The public web name (/b/<name>) is made when the company name is first added.
create or replace function set_brand_handle() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.handle is null and new.org_name is not null then new.handle := brand_handle_for(new.org_name, new.user_id); end if;
  return new;
end $$;
drop trigger if exists organisation_profiles_handle on organisation_profiles;
create trigger organisation_profiles_handle before insert or update of org_name on organisation_profiles
  for each row execute function set_brand_handle();

-- 4. A brand collab needs the company details first.
drop policy if exists brand_collabs_details_first on brand_collabs;
create policy brand_collabs_details_first on brand_collabs as restrictive for insert to authenticated
  with check (exists (select 1 from organisation_profiles o where o.user_id = (select auth.uid()) and o.org_name is not null));
