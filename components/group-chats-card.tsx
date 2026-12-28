import { UsersRound } from "lucide-react";
import Link from "next/link";
import type { GroupChatSummary } from "@/lib/groups/chat";
import { GroupBadge } from "./group-badge";

/** The chats of the groups you're in, above your one-to-one chats on Messages. */
export function GroupChatsCard({ chats }: { chats: GroupChatSummary[] }) {
  return (
    <section className="card p-2">
      <h2 className="flex items-center gap-2 px-3 pt-3 pb-2 font-semibold">
        <UsersRound size={18} /> Group chats
      </h2>
      <ul>
        {chats.map((c) => (
          <li key={c.group_id}>
            <Link href={`/groups/${c.slug}?tab=chat`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-sunken">
              <GroupBadge name={c.name} size={44} />
              <span className="min-w-0 flex-1">
                <span className={`block truncate ${c.unread ? "font-semibold" : "font-medium"}`}>{c.name}</span>
                <span className="block truncate text-sm text-muted">
                  {c.last_body ? `${c.last_from_me ? "You" : (c.last_sender ?? "Member").split(" ")[0]}: ${c.last_body}` : "No messages yet. Say hi!"}
                </span>
              </span>
              {c.unread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-bold text-ink">{c.unread}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
