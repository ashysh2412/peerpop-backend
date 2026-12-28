import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { EmptyIcon } from "@/components/empty-icon";
import { InboxPane } from "@/components/inbox-list";
import { RequestsRail } from "@/components/rail";
import { InboxSkeleton } from "@/components/skeleton";
import { getNetwork, getWaitingRequests } from "@/lib/connections/data";
import { getInbox } from "@/lib/messages/data";
import { BrandChatsCard } from "@/components/brand-chats-card";
import { getBrandChats } from "@/lib/brand-collabs/data";
import { GroupChatsCard } from "@/components/group-chats-card";
import { getGroupChats } from "@/lib/groups/chat";
import { requireUser } from "@/lib/profile/data";

export const metadata: Metadata = { title: "Messages · Peerpop" };

function currentTime() {
  return Date.now();
}

export default function MessagesPage() {
  return (
    <main className="page">
      <Suspense fallback={<InboxSkeleton />}>
        <Inbox />
      </Suspense>
    </main>
  );
}

async function Inbox() {
  const { supabase, user } = await requireUser("/messages");
  const [chats, waiting, network, brandChats, groupChats] = await Promise.all([
    getInbox(supabase),
    getWaitingRequests(supabase, user.id),
    getNetwork(supabase, user.id),
    getBrandChats(supabase),
    getGroupChats(supabase),
  ]);
  // Connections you haven't chatted with yet: the quickest way to start something.
  const chatted = new Set(chats.map((c) => c.other_id));
  const fresh = network.connections.filter((r) => !chatted.has(r.profile.user_id)).slice(0, 6);

  return (
    <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
      {brandChats.length > 0 || groupChats.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-4">
          {brandChats.length > 0 && <BrandChatsCard chats={brandChats} />}
          {groupChats.length > 0 && <GroupChatsCard chats={groupChats} />}
          <InboxPane chats={chats} now={currentTime()} />
        </div>
      ) : (
        <InboxPane chats={chats} now={currentTime()} />
      )}
      {/* Wide screens: the right pane shows what you can do next instead of an empty "pick a chat" box. */}
      <section className="card hidden flex-col items-center justify-center gap-6 p-10 text-center lg:flex lg:h-[calc(100dvh-150px)]">
        <EmptyIcon icon={MessageCircle} />
        <div>
          <p className="font-semibold">Pick a chat on the left, or start a new one</p>
          <p className="mt-1 text-sm text-muted">You can message anyone you&apos;re connected with, or anyone in your groups.</p>
        </div>
        {fresh.length > 0 && (
          <div className="flex w-full max-w-md flex-col gap-3">
            <p className="text-xs font-semibold text-muted">Say hi to</p>
            <ul className="grid grid-cols-3 gap-3">
              {fresh.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/messages/${r.profile.handle}`}
                    className="flex flex-col items-center gap-2 rounded-xl p-3 text-sm font-medium transition-colors hover:bg-sunken"
                  >
                    <Avatar path={r.profile.photo_path} name={r.profile.display_name} size={48} />
                    <span className="w-full truncate">{r.profile.display_name.split(" ")[0]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {waiting.total > 0 && (
          <div className="w-full max-w-md text-left">
            <RequestsRail {...waiting} />
          </div>
        )}
      </section>
    </div>
  );
}
