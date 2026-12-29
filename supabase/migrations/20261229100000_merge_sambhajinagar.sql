-- SQL 47: "Chhatrapati Sambhajinagar" was listed as two cities ("Chhatrapati" and "Sambhajinagar").
-- Makes it one city and moves everyone and everything from "Chhatrapati" to it. Nothing is deleted:
-- the old "Chhatrapati" entry is only switched off.

-- 1. The one city, with its full name.
insert into cities (slug, name) values ('sambhajinagar', 'Chhatrapati Sambhajinagar')
on conflict (slug) do update set name = excluded.name, is_active = true;

-- 2. Every table that stores a city (members, brands, brand deals, news…) moves from "chhatrapati".
do $$
declare r record;
begin
  for r in
    select kcu.table_name, kcu.column_name
    from information_schema.referential_constraints rc
    join information_schema.key_column_usage kcu on kcu.constraint_name = rc.constraint_name and kcu.constraint_schema = rc.constraint_schema
    join information_schema.key_column_usage pk on pk.constraint_name = rc.unique_constraint_name and pk.constraint_schema = rc.unique_constraint_schema
    where rc.constraint_schema = 'public' and pk.table_name = 'cities'
  loop
    execute format('update public.%I set %I = %L where %I = %L', r.table_name, r.column_name, 'sambhajinagar', r.column_name, 'chhatrapati');
  end loop;
end $$;

-- Creator News stores a city without a link to the list, so it's moved by name.
update creator_news set city_slug = 'sambhajinagar' where city_slug = 'chhatrapati';

-- 3. The old entry stays, switched off.
update cities set is_active = false where slug = 'chhatrapati';

-- Check: how many members are now in Chhatrapati Sambhajinagar.
select count(*) as members_in_chhatrapati_sambhajinagar from creator_profiles where city_slug = 'sambhajinagar';
