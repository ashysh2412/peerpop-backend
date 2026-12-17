-- SQL 36: Brand / Agency profiles (logo, about, more links, a public page /b/<handle>).
-- Additive only: new columns on organisation_profiles (all optional), a short web name filled in
-- for every brand, and two read-only helpers so creators can open a brand's page.
-- Nothing a creator can do changes. Brands still can't post, like, comment or connect.

alter table organisation_profiles add column if not exists handle text;
alter table organisation_profiles add column if not exists logo_path text check (char_length(logo_path) <= 300);
alter table organisation_profiles add column if not exists about text check (char_length(about) <= 600);
alter table organisation_profiles add column if not exists youtube_url text
  check (youtube_url ~* '^https://(www\.|m\.)?(youtube\.com|youtu\.be)/[^ ]+$' and char_length(youtube_url) <= 200);
alter table organisation_profiles add column if not exists linkedin_url text
  check (linkedin_url ~* '^https://([a-z]+\.)?linkedin\.com/[^ ]+$' and char_length(linkedin_url) <= 200);

-- The web name: "novamobiles" from "Nova Mobiles", with 4 extra characters if it's taken.
create or replace function brand_handle_for(p_name text, p_user uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare base text; pick text;
begin
  base := left(lower(regexp_replace(coalesce(p_name, ''), '[^A-Za-z0-9]+', '', 'g')), 24);
  if char_length(base) < 3 then base := 'brand' || base; end if;
  pick := base;
  if exists (select 1 from organisation_profiles where handle = pick and user_id <> p_user) then
    pick := base || substr(md5(p_user::text), 1, 4);
  end if;
  return pick;
end $$;
revoke all on function brand_handle_for(text, uuid) from public, anon, authenticated;

-- Fill it in for brands that already signed up.
-- (One at a time, so two brands with the same name don't get the same web name.)
do $$
declare r record;
begin
  for r in select user_id, org_name from organisation_profiles where handle is null order by created_at loop
    update organisation_profiles set handle = brand_handle_for(r.org_name, r.user_id) where user_id = r.user_id;
  end loop;
end $$;

-- New brands get one automatically when they sign up.
create or replace function set_brand_handle() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.handle is null then new.handle := brand_handle_for(new.org_name, new.user_id); end if;
  return new;
end $$;
drop trigger if exists organisation_profiles_handle on organisation_profiles;
create trigger organisation_profiles_handle before insert on organisation_profiles
  for each row execute function set_brand_handle();

create unique index if not exists organisation_profiles_handle_key on organisation_profiles (handle);
alter table organisation_profiles drop constraint if exists organisation_handle_format;
alter table organisation_profiles add constraint organisation_handle_format
  check (handle is null or handle ~ '^[a-z0-9]{3,30}$');

-- Brands can change their own logo, about and links (not their web name or Brand/Agency).
grant update (logo_path, about, youtube_url, linkedin_url) on organisation_profiles to authenticated;

-- A brand's public page. No contact person, no email: talk happens in Peerpop chat.
create or replace function brand_public_profile(p_handle text)
returns table (user_id uuid, handle text, org_type text, org_name text, industry text, city_slug text,
  website_url text, instagram_handle text, youtube_url text, linkedin_url text, about text, logo_path text,
  created_at timestamptz, open_collabs bigint)
language sql stable security definer set search_path = public as $$
  select o.user_id, o.handle, o.org_type, o.org_name, o.industry, o.city_slug, o.website_url, o.instagram_handle,
    o.youtube_url, o.linkedin_url, o.about, o.logo_path, o.created_at,
    (select count(*) from brand_collabs b where b.org_id = o.user_id and b.status = 'open' and b.closes_at > now())
  from organisation_profiles o
  where o.handle = lower(p_handle)
$$;
revoke all on function brand_public_profile(text) from public;
grant execute on function brand_public_profile(text) to anon, authenticated;

-- Web name and logo for brand collab cards, so creators can tap through to the brand's page.
create or replace function brand_faces(p_ids uuid[])
returns table (user_id uuid, handle text, logo_path text)
language sql stable security definer set search_path = public as $$
  select o.user_id, o.handle, o.logo_path from organisation_profiles o where o.user_id = any (p_ids)
$$;
revoke all on function brand_faces(uuid[]) from public, anon;
grant execute on function brand_faces(uuid[]) to authenticated;
