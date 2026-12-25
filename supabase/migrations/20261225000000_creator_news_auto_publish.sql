-- SQL 43: Creator News goes live by itself every morning (25 Dec 2026).
-- The owner asked for "auto mode": what the daily helper finds (news, events, brand deals) shows on
-- Home and /news straight away, with no Publish press. Admin → Creator News can still Hide or Edit
-- anything. Nothing is ever deleted: older items stay in the table.
-- Safe: it only changes the daily helper's function (same key check, same 40-a-day limit) and
-- publishes the daily items still waiting as drafts. No table or member data changes.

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
  insert into creator_news (kind, status, published_at, title, summary, source_name, url, tag, item_date, end_date, city_slug, place, added_by)
  values (p_kind, 'published', now(), p_title, coalesce(p_summary, ''), p_source_name, p_url, nullif(p_tag, ''), p_item_date, p_end_date,
          nullif(p_city_slug, ''), nullif(p_place, ''), 'daily')
  on conflict (kind, url) do nothing
  returning id into added;
  return case when added is null then 'already there' else 'added' end;
end $$;

revoke all on function submit_news_draft(text, text, text, text, text, text, text, date, date, text, text) from public;
grant execute on function submit_news_draft(text, text, text, text, text, text, text, date, date, text, text) to anon, authenticated;

-- Daily items still waiting as drafts go live now too (hidden ones stay hidden).
update creator_news set status = 'published', published_at = coalesce(published_at, now())
where status = 'draft' and added_by = 'daily';
