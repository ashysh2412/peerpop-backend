import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ChatThread } from "@/components/chat-thread";
import { InboxPane } from "@/components/inbox-list";
import { ChatSkeleton } from "@/components/skeleton";
import { getConnection, involvesOfficial } from "@/lib/connections/data";
import { getInbox, getThread } from "@/lib/messages/data";
import { CITIES, SKILLS, labelFor } from "@/lib/catalog";
import { getProfileByHandle, requireUser } from "@/lib/profile/data";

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
  const [connection, official, thread, chats] = await Promise.all([
    getConnection(supabase, user.id, other.user_id),
    involvesOfficial(supabase, user.id, other.user_id),
    getThread(supabase, user.id, other.user_id),
    getInbox(supabase),
  ]);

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
        canSend={connection?.status === "accepted" || official}
      />
    </div>
  );
}
