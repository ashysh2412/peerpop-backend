import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ChatThread } from "@/components/chat-thread";
import { InboxPane } from "@/components/inbox-list";
import { ChatSkeleton } from "@/components/skeleton";
import { getConnection, involvesOfficial, shareAGroup } from "@/lib/connections/data";
import { getInbox, getThread } from "@/lib/messages/data";
import { CITIES, SKILLS, labelFor } from "@/lib/catalog";
import { getProfileByHandle, requireUser } from "@/lib/profile/data";
import { chatStarters, type StarterCollab } from "@/lib/messages/starters";

export const metadata: Metadata = { title: "Messages · Peerpop" };

function currentTime() {
  return Date.now();
}

export default function ChatPage({ params }: PageProps<"/messages/[handle]">) {
  return (
    <main className="page">
      <Suspense fallback={<ChatSkeleton />}>
        <Chat params={params} />
      </Suspense>
    </main>
  );
}

async function Chat({ params }: Pick<PageProps<"/messages/[handle]">, "params">) {
  const { handle } = await params;
  const { supabase, user } = await requireUser(`/messages/${handle}`);
  const other = await getProfileByHandle(supabase, decodeURIComponent(handle));
  if (!other) notFound();
  if (other.user_id === user.id) redirect("/messages");

  // Opening the chat reads everything they sent.
  await supabase.rpc("mark_messages_read", { other: other.user_id });
  const [connection, official, groupMates, thread, chats, mine, collab] = await Promise.all([
    getConnection(supabase, user.id, other.user_id),
    involvesOfficial(supabase, user.id, other.user_id),
    shareAGroup(supabase, user.id, other.user_id),
    getThread(supabase, user.id, other.user_id),
    getInbox(supabase),
    supabase.from("creator_profiles").select("display_name, city_slug, niches").eq("user_id", user.id).maybeSingle(),
    sharedCollab(supabase, user.id, other.user_id),
  ]);
  // First lines built from both profiles (owner, 18 Dec). Not in chats with the Peerpop account.
  const starters = official
    ? undefined
    : chatStarters(
        { name: mine.data?.display_name ?? null, city: mine.data?.city_slug ?? null, niches: mine.data?.niches ?? [] },
        { name: other.display_name, city: other.city_slug, niches: other.niches ?? [] },
        collab,
      );

  return (
    <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
      <InboxPane chats={chats} active={other.handle} now={currentTime()} className="hidden lg:flex" />
      <ChatThread
        key={other.user_id}
        me={user.id}
        other={{
          id: other.user_id,
          handle: other.handle,
          name: other.display_name,
          photo: other.photo_path,
          sub: [other.city_slug ? labelFor(CITIES, other.city_slug) : null, ...other.skills.slice(0, 1).map((k) => labelFor(SKILLS, k))].filter(Boolean).join(", "),
        }}
        initial={thread}
        canSend={connection?.status === "accepted" || official || groupMates}
        starters={starters}
      />
    </div>
  );
}

/** The newest accepted collab between the two of you (either one posted it), for the first chat line. */
async function sharedCollab(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], me: string, other: string): Promise<StarterCollab | null> {
  const { data } = await supabase
    .from("collab_interests")
    .select("user_id, responded_at, collab_posts!inner(title, author_id)")
    .eq("status", "accepted")
    .in("user_id", [me, other])
    .order("responded_at", { ascending: false })
    .limit(20);
  type Row = { user_id: string; collab_posts: { title: string; author_id: string } | { title: string; author_id: string }[] };
  for (const r of (data ?? []) as Row[]) {
    const post = Array.isArray(r.collab_posts) ? r.collab_posts[0] : r.collab_posts;
    if (!post) continue;
    if (r.user_id === other && post.author_id === me) return { title: post.title, mine: true };
    if (r.user_id === me && post.author_id === other) return { title: post.title, mine: false };
  }
  return null;
}
