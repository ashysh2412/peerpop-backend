-- SQL 40: Creator News (23 Dec 2026).
-- A "Creator News" section on Home and at www.peerpop.in/news: creator news, upcoming events and
-- brand deals. Each item is a short summary in our own words with a link to its source.
-- A daily helper drafts items; nothing shows until the admin publishes it in Admin → Creator News.
-- Additive and safe: one new table and one new function. Nothing existing changes.

create table if not exists creator_news (
  id uuid primary key default gen_random_uuid(),
  -- news = news story, event = creator event, deal = brand deal / paid opportunity
  kind text not null check (kind in ('news', 'event', 'deal')),
  status text not null default 'draft' check (status in ('draft', 'published', 'hidden')),
  title text not null check (char_length(title) between 3 and 140),
  summary text not null default '' check (char_length(summary) <= 400),
  -- Small label: YouTube, Instagram, Creators, Report... For deals: Paid, Barter, Commission.
  tag text check (tag is null or char_length(tag) <= 24),
  source_name text not null check (char_length(source_name) between 2 and 60),
  url text not null check (url ~ '^https://' and char_length(url) <= 600),
  -- news: the story's date. event: first day. deal: when it was posted.
  item_date date,
  -- event: last day. deal: last day to apply.
  end_date date,
  -- event / deal: the city (Peerpop city slug) if it's in one, and the place as shown ("Dubai", "Online").
  city_slug text,
  place text check (place is null or char_length(place) <= 60),
  added_by text not null default 'admin' check (added_by in ('admin', 'daily')),
  created_at timestamptz not null default now(),
  published_at timestamptz,
  unique (kind, url)
);

create index if not exists creator_news_published on creator_news (status, kind, published_at desc);

alter table creator_news enable row level security;

-- Everyone (members and website visitors) can read published items. Only the server writes.
drop policy if exists "published creator news is public" on creator_news;
create policy "published creator news is public" on creator_news
  for select to anon, authenticated
  using (status = 'published');

-- The daily helper adds DRAFTS only, with its own key (only a fingerprint of the key is kept here).
-- It can't publish, edit or delete anything, and it can add at most 40 drafts a day.
create or replace function submit_news_draft(
  p_key text,
  p_kind text,
  p_title text,
  p_summary text,
  p_source_name text,
  p_url text,
  p_tag text default null,
  p_item_date date default null,
  p_end_date date default null,
  p_city_slug text default null,
  p_place text default null
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  added uuid;
begin
  if p_key is null
     or encode(sha256(convert_to(p_key, 'UTF8')), 'hex') <> 'be30b5f9926eec156981bae2a39c8a9aec7c447028e056ec04955da79797e9bb' then
    raise exception 'wrong key' using errcode = '42501';
  end if;
  if (select count(*) from creator_news where added_by = 'daily' and created_at > now() - interval '1 day') >= 40 then
    return 'limit';
  end if;
  insert into creator_news (kind, title, summary, source_name, url, tag, item_date, end_date, city_slug, place, added_by)
  values (p_kind, p_title, coalesce(p_summary, ''), p_source_name, p_url, nullif(p_tag, ''), p_item_date, p_end_date,
          nullif(p_city_slug, ''), nullif(p_place, ''), 'daily')
  on conflict (kind, url) do nothing
  returning id into added;
  return case when added is null then 'already there' else 'added' end;
end $$;

revoke all on function submit_news_draft(text, text, text, text, text, text, text, date, date, text, text) from public;
grant execute on function submit_news_draft(text, text, text, text, text, text, text, date, date, text, text) to anon, authenticated;
