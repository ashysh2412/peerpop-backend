-- SQL 40: Creator News. Visitors see only published items; the daily helper can only add drafts, with its key.
insert into creator_news (kind, status, title, source_name, url) values
  ('news', 'published', 'Published story', 'Site', 'https://example.com/a'),
  ('news', 'draft', 'Draft story', 'Site', 'https://example.com/b');

set role anon;
select t.check((select count(*) = 1 from creator_news), 'visitors see only published items');
select t.expect_error($$insert into creator_news (kind, title, source_name, url) values ('news', 'x y z', 'Site', 'https://example.com/c')$$, 'visitors cannot add items');
update creator_news set status = 'published';
reset role;
select t.check((select status = 'draft' from creator_news where url = 'https://example.com/b'), 'visitors cannot publish drafts');
set role anon;
select t.expect_error($$select submit_news_draft('wrong-key', 'news', 'Title here', 'Sum', 'Site', 'https://example.com/d')$$, 'wrong key is refused');
reset role;

set role authenticated;
select t.check((select count(*) = 1 from creator_news), 'members see only published items');
reset role;
select 'creator news tests: all checks passed';
