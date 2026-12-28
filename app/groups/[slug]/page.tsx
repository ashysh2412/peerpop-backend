import type { Metadata } from "next";
import { Inbox, Lock, LogOut, MessageCircle, MoreHorizontal, Users } from "lucide-react";
import { EmptyIcon } from "@/components/empty-icon";
import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { GroupBadge, GroupCover, groupRelation } from "@/components/group-badge";
import { PostCard } from "@/components/post-card";
import { PostComposer } from "@/components/post-composer";
import { GroupSkeleton } from "@/components/skeleton";
import { CITIES, labelFor } from "@/lib/catalog";
import { FEED_PAGE } from "@/lib/feed/data";
import { getGroup, getGroupFeed, getMembers, getRequests } from "@/lib/groups/data";
import { getGroupChat, getGroupChats } from "@/lib/groups/chat";
import { GroupChat } from "@/components/group-chat";
import { CountBadge } from "@/components/count-badge";
import { requireUser } from "@/lib/profile/data";
import { AppShell, loadShell } from "@/components/app-shell";
import { ConfirmForm } from "@/components/confirm-form";
import { Dropdown } from "@/components/dropdown";
import { RailSection } from "@/components/rail";
import { joinGroup, leaveGroup, removeMember, respondToRequest } from "../actions";

export const metadata: Metadata = { title: "Group · Peerpop" };

function currentTime() {
  return Date.now();
}

export default function GroupPage({ params, searchParams }: PageProps<"/groups/[slug]">) {
  return (
    <main className="page">
      <Suspense fallback={<GroupSkeleton />}>
        <Group params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Group({ params, searchParams }: PageProps<"/groups/[slug]">) {
  const { slug } = await params;
  const { tab, before, note } = await searchParams;
  const { supabase, user } = await requireUser(`/groups/${slug}`);
  const group = await getGroup(supabase, slug);
  if (!group) notFound();
  const isMember = group.my_status === "member";
  const isAdmin = isMember && group.my_role === "admin";
  const canRead = isMember || group.join_type === "open";
  const view =
    tab === "members" ? "members" : tab === "requests" && isAdmin ? "requests" : tab === "chat" && isMember ? "chat" : "posts";
  const cursor = typeof before === "string" && !Number.isNaN(Date.parse(before)) ? before : null;

  const [shell, posts, members, requests, chat, chats] = await Promise.all([
    loadShell(supabase, user),
    canRead && view === "posts" ? getGroupFeed(supabase, group.id, cursor) : Promise.resolve([]),
    canRead ? getMembers(supabase, group.id) : Promise.resolve([]),
    isAdmin ? getRequests(supabase, group.id) : Promise.resolve([]),
    view === "chat" ? getGroupChat(supabase, group.id) : Promise.resolve(null),
    // Unread count on the Chat tab. Empty until the group chat SQL is run.
    isMember ? getGroupChats(supabase) : Promise.resolve([]),
  ]);
  const chatUnread = view === "chat" ? 0 : (chats.find((c) => c.group_id === group.id)?.unread ?? 0);
  const { profile } = shell;
  const now = currentTime();

  const requestRows = (
    <ul className="flex flex-col gap-3">
      {requests.map((r) => (
        <li key={r.user_id} className="flex flex-wrap items-center gap-3">
          <Link href={`/creators/${r.profile!.handle}`} className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar path={r.profile!.photo_path} name={r.profile!.display_name} size={32} />
            <span className="truncate text-sm font-semibold hover:underline">{r.profile!.display_name}</span>
          </Link>
          <form action={respondToRequest} className="flex gap-2">
            <input type="hidden" name="group_id" value={group.id} />
            <input type="hidden" name="user_id" value={r.user_id} />
            <button name="accept" value="1" className="btn-primary btn-sm">
              Accept
            </button>
            <button name="accept" value="0" className="btn-secondary btn-sm">
              Decline
            </button>
          </form>
        </li>
      ))}
    </ul>
  );

  // Right column: what the group is, who's in it, and (for admins) who's waiting to get in.
  const right = (
    <>
      {group.about && (
        <RailSection title="About">
          <p className="text-sm leading-relaxed whitespace-pre-line">{group.about}</p>
        </RailSection>
      )}
      {isAdmin && requests.length > 0 && (
        <RailSection title={<>Join requests <CountBadge count={requests.length} className="ml-1 align-middle" /></>}>{requestRows}</RailSection>
      )}
      {members.length > 0 && (
        <RailSection title={`Members · ${group.member_count}`} href={`/groups/${slug}?tab=members`}>
          <ul className="flex flex-col gap-2">
            {members.slice(0, 5).map((m) => (
              <li key={m.user_id}>
                <Link href={`/creators/${m.profile!.handle}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-sunken">
                  <Avatar path={m.profile!.photo_path} name={m.profile!.display_name} size={32} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{m.profile!.display_name}</span>
                  {m.role === "admin" && <span className="text-xs text-muted">Admin</span>}
                </Link>
              </li>
            ))}
          </ul>
        </RailSection>
      )}
    </>
  );

  return (
    <AppShell shell={shell} right={right}>
      <BackLink href="/groups">All groups</BackLink>
      <header className="card flex flex-col gap-4 overflow-hidden pb-5">
        {/* Same cover as the group's card on the Groups list: it says whether it's yours, joined or requested. */}
        <GroupCover relation={groupRelation(group)} className="h-20" />
        <div className="-mt-10 flex flex-wrap items-end gap-x-4 gap-y-3 px-5">
          <GroupBadge name={group.name} size={64} className="relative ring-4 ring-card" />
          {/* Name and details sit fully below the cover, the options button stays top right. */}
          <div className="order-last w-full min-w-0">
            <h1 className="page-title">{group.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span className="flex items-center gap-1">
                <Users size={14} /> {group.member_count} {group.member_count === 1 ? "member" : "members"}
              </span>
              {group.join_type === "approval" && (
                <span className="flex items-center gap-1">
                  <Lock size={14} /> Members only
                </span>
              )}
              {isAdmin && <span>You&apos;re an admin</span>}
            </p>
          </div>
          {isMember && (
            <Dropdown
              className="relative ml-auto"
              summary={
                <>
                  <MoreHorizontal size={18} />
                  <span className="sr-only">Group options</span>
                </>
              }
              summaryClassName="btn-secondary h-10 w-10 cursor-pointer list-none p-0 [&::-webkit-details-marker]:hidden"
            >
              <div className="card absolute right-0 z-20 mt-2 w-44 p-1.5 shadow-lg">
                <ConfirmForm action={leaveGroup} message={`Leave ${group.name}?`}>
                  <input type="hidden" name="group_id" value={group.id} />
                  <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft">
                    <LogOut size={15} /> Leave group
                  </button>
                </ConfirmForm>
              </div>
            </Dropdown>
          )}
        </div>
        {group.about && <p className="line-clamp-3 px-5 text-sm leading-relaxed whitespace-pre-line text-muted lg:hidden">{group.about}</p>}
        <div className="flex flex-wrap gap-2 px-5 empty:hidden">
          {isMember ? null : group.my_status === "pending" ? (
            <form action={leaveGroup} className="flex items-center gap-2">
              <input type="hidden" name="group_id" value={group.id} />
              <span className="text-sm text-muted">Request sent</span>
              <button className="btn-ghost btn-sm">Cancel request</button>
            </form>
          ) : (
            <form action={joinGroup}>
              <input type="hidden" name="group_id" value={group.id} />
              <button className="btn-primary">{group.join_type === "open" ? "Join group" : "Ask to join"}</button>
            </form>
          )}
        </div>
        {note === "last-admin" && (
          <p className="mx-5 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-ink">
            You&apos;re the only admin, so you can&apos;t leave while the group has other members.
          </p>
        )}
      </header>

      {canRead ? (
        <>
          <nav className="tabs self-start border border-line bg-card!">
            <Link href={`/groups/${slug}`} className={view === "posts" ? "tab bg-brand font-semibold text-ink hover:text-ink" : "tab"}>
              Posts
            </Link>
            {isMember && (
              <Link href={`/groups/${slug}?tab=chat`} className={view === "chat" ? "tab bg-brand font-semibold text-ink hover:text-ink" : "tab"}>
                Chat {chatUnread > 0 && <CountBadge count={chatUnread} className="ml-1" />}
              </Link>
            )}
            <Link href={`/groups/${slug}?tab=members`} className={view === "members" ? "tab bg-brand font-semibold text-ink hover:text-ink" : "tab"}>
              Members
            </Link>
            {isAdmin && (
              <Link href={`/groups/${slug}?tab=requests`} className={`lg:hidden ${view === "requests" ? "tab bg-brand font-semibold text-ink hover:text-ink" : "tab"}`}>
                Requests <CountBadge count={requests.length} className="ml-1" />
              </Link>
            )}
          </nav>

          {view === "posts" && (
            <div className="flex flex-col gap-4">
              {isMember && !cursor && (
                <PostComposer
                  userId={user.id}
                  firstName={profile.display_name.split(" ")[0]}
                  name={profile.display_name}
                  photo={profile.photo_path}
                  groupId={group.id}
                  placeholder="Share with the group"
                />
              )}
              {posts.length === 0 ? (
                <div className="empty">
                  <EmptyIcon icon={MessageCircle} />
                  <p className="font-semibold text-ink">No posts yet</p>
                  <p className="text-sm">{isMember ? "Say hello and start the conversation." : "Join to start the conversation."}</p>
                </div>
              ) : (
                posts.map((p) => <PostCard key={p.id} post={p} me={user.id} now={now} canModerate={isAdmin} />)
              )}
              {posts.length === FEED_PAGE && (
                <Link href={`/groups/${slug}?before=${encodeURIComponent(posts[posts.length - 1].created_at)}`} className="btn-secondary self-center">
                  Older posts
                </Link>
              )}
            </div>
          )}

          {view === "chat" &&
            (chat ? (
              <GroupChat
                me={user.id}
                groupId={group.id}
                groupName={group.name}
                isAdmin={isAdmin}
                initial={chat}
                people={Object.fromEntries(
                  members.map((m) => [m.user_id, { handle: m.profile!.handle, name: m.profile!.display_name, photo: m.profile!.photo_path }]),
                )}
              />
            ) : (
              <div className="empty">
                <EmptyIcon icon={MessageCircle} />
                <p className="font-semibold text-ink">Group chat is coming soon</p>
              </div>
            ))}

          {view === "members" && (
            <ul className="card divide-y divide-line overflow-hidden">
              {members.map((m) => (
                <li key={m.user_id} className="flex items-center gap-3 p-4">
                  <Link href={`/creators/${m.profile!.handle}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar path={m.profile!.photo_path} name={m.profile!.display_name} size={44} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold hover:underline">{m.profile!.display_name}</span>
                      <span className="block text-xs text-muted">
                        {m.role === "admin" ? "Admin" : m.profile!.city_slug ? labelFor(CITIES, m.profile!.city_slug) : "Member"}
                      </span>
                    </span>
                  </Link>
                  {/* Members can message each other privately, without connecting first. */}
                  {isMember && m.user_id !== user.id && (
                    <Link href={`/messages/${m.profile!.handle}`} className="btn-secondary btn-sm" aria-label={`Message ${m.profile!.display_name}`}>
                      <MessageCircle size={14} aria-hidden /> Message
                    </Link>
                  )}
                  {isAdmin && m.user_id !== user.id && (
                    <form action={removeMember}>
                      <input type="hidden" name="group_id" value={group.id} />
                      <input type="hidden" name="user_id" value={m.user_id} />
                      <button className="btn-ghost btn-sm">Remove</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}

          {view === "requests" &&
            (requests.length === 0 ? (
              <div className="empty">
                <EmptyIcon icon={Inbox} />
                <p className="font-semibold text-ink">No requests right now</p>
              </div>
            ) : (
              <div className="card p-4">{requestRows}</div>
            ))}
        </>
      ) : (
        <div className="empty">
          <EmptyIcon icon={Lock} />
          <p className="font-semibold text-ink">Only members can see the posts</p>
          <p className="text-sm">Ask to join, and an admin will let you in.</p>
        </div>
      )}
    </AppShell>
  );
}
