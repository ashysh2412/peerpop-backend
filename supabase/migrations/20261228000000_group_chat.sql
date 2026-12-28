-- SQL 45: Group chat (28 Dec 2026).
-- 1. Every group gets a Chat: all members talk together in real time. Works for the groups that
--    already exist, with their current members (it reads group_members).
-- 2. Members of the same group can also message each other one-to-one in Messages, without
--    connecting first. Blocks still win, and to stop spam from one-tap joins of open groups, a
--    member can start at most 10 NEW chats a day with group-mates they aren't connected to.
-- No emails and no bells for group chat messages (unread counts show on screen only).
-- Safe and additive: two new tables, a few functions, and guard_messages gets one more "allowed"
-- case. No existing member data is changed. Safe to run more than once.

-- ---------------------------------------------------------------------------
-- 1. Group chat messages
-- ---------------------------------------------------------------------------

create table if not exists group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  sender_id uuid not null references creator_profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists group_messages_by_group on group_messages (group_id, created_at desc);
create index if not exists group_messages_by_sender on group_messages (sender_id, created_at desc);

-- When each member last opened their group's chat, for the unread count.
create table if not exists group_chat_reads (
  group_id uuid not null references groups on delete cascade,
  user_id uuid not null references creator_profiles on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- Only members post, at most 300 group messages a day (same as one-to-one chat).
create or replace function guard_group_messages() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_client_role() then return new; end if;
  if not is_group_member(new.group_id) or new.sender_id <> (select auth.uid()) then
    raise exception 'join the group to chat';
  end if;
  new.created_at := now();
  new.deleted_at := null;
  if (select count(*) from group_messages where sender_id = new.sender_id and created_at > now() - interval '1 day') >= 300 then
    raise exception 'daily message limit reached';
  end if;
  return new;
end $$;
drop trigger if exists group_messages_guard on group_messages;
create trigger group_messages_guard before insert on group_messages for each row execute function guard_group_messages();

alter table group_messages enable row level security;
alter table group_chat_reads enable row level security;

drop policy if exists group_messages_read on group_messages;
create policy group_messages_read on group_messages for select to authenticated using (is_group_member(group_id));
drop policy if exists group_messages_send on group_messages;
create policy group_messages_send on group_messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and is_group_member(group_id));
revoke update, delete on group_messages from anon, authenticated;
revoke insert, select on group_messages from anon;

drop policy if exists group_chat_reads_own on group_chat_reads;
create policy group_chat_reads_own on group_chat_reads for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete on group_chat_reads from anon, authenticated;
revoke select on group_chat_reads from anon;

-- "Delete for everyone": the sender within 1 hour, or a group admin any time (to remove spam).
create or replace function delete_group_message(mid uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update group_messages
  set body = 'This message was deleted', deleted_at = now()
  where id = mid and deleted_at is null
    and ((sender_id = auth.uid() and created_at > now() - interval '1 hour') or is_group_admin(group_id));
  return found;
end $$;

-- Opening the chat marks it read.
create or replace function mark_group_chat_read(g uuid) returns void
language sql security definer set search_path = public as $$
  insert into group_chat_reads (group_id, user_id, last_read_at)
  select g, auth.uid(), now() where is_group_member(g)
  on conflict (group_id, user_id) do update set last_read_at = now()
$$;

-- My groups' chats, newest message first, with unread counts (for Messages and the group tab).
create or replace function get_group_chats()
returns table (group_id uuid, slug text, name text, last_body text, last_sender text, last_at timestamptz, last_from_me boolean, unread int)
language sql stable security definer set search_path = public as $$
  select g.id, g.slug, g.name, l.body, p.display_name, l.created_at, l.sender_id = auth.uid(),
    (select count(*)::int from group_messages u
     where u.group_id = g.id and u.sender_id <> auth.uid() and u.deleted_at is null
       and u.created_at > coalesce((select r.last_read_at from group_chat_reads r where r.group_id = g.id and r.user_id = auth.uid()), m.created_at))
  from group_members m
  join groups g on g.id = m.group_id
  left join lateral (select * from group_messages x where x.group_id = g.id order by x.created_at desc limit 1) l on true
  left join creator_profiles p on p.user_id = l.sender_id
  where m.user_id = auth.uid() and m.status = 'member'
  order by l.created_at desc nulls last, g.name
$$;

revoke execute on function delete_group_message(uuid) from public, anon;
revoke execute on function mark_group_chat_read(uuid) from public, anon;
revoke execute on function get_group_chats() from public, anon;
grant execute on function delete_group_message(uuid) to authenticated;
grant execute on function mark_group_chat_read(uuid) to authenticated;
grant execute on function get_group_chats() to authenticated;

-- New group messages arrive live (Supabase Realtime respects the read policy above).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'group_messages') then
    alter publication supabase_realtime add table group_messages;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. One-to-one messages between members of the same group
-- ---------------------------------------------------------------------------

create or replace function share_a_group(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from group_members x join group_members y on y.group_id = x.group_id
    where x.user_id = a and y.user_id = b and x.status = 'member' and y.status = 'member'
  )
$$;
revoke execute on function share_a_group(uuid, uuid) from public, anon;
grant execute on function share_a_group(uuid, uuid) to authenticated;

create or replace function guard_messages() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_client_role() then return new; end if;
  if is_blocked_between(new.sender_id, new.recipient_id)
     or not (are_connected(new.sender_id, new.recipient_id) or is_official(new.sender_id) or is_official(new.recipient_id)
             or share_a_group(new.sender_id, new.recipient_id)) then
    raise exception 'you can only message your connections';
  end if;
  -- Group-mates who aren't connected: at most 10 brand-new chats a day (a reply never counts).
  if not are_connected(new.sender_id, new.recipient_id) and not is_official(new.sender_id) and not is_official(new.recipient_id)
     and not exists (select 1 from messages where least(sender_id, recipient_id) = least(new.sender_id, new.recipient_id)
                       and greatest(sender_id, recipient_id) = greatest(new.sender_id, new.recipient_id))
     and (select count(*) from messages f
          where f.sender_id = new.sender_id and f.created_at > now() - interval '1 day'
            and not exists (select 1 from messages e where least(e.sender_id, e.recipient_id) = least(f.sender_id, f.recipient_id)
                              and greatest(e.sender_id, e.recipient_id) = greatest(f.sender_id, f.recipient_id)
                              and e.created_at < f.created_at)
            and not are_connected(f.sender_id, f.recipient_id)) >= 10 then
    raise exception 'new chat limit reached';
  end if;
  new.created_at := now();
  new.read_at := null;
  if (select count(*) from messages where sender_id = new.sender_id and created_at > now() - interval '1 day') >= 300 then
    raise exception 'daily message limit reached';
  end if;
  return new;
end $$;
