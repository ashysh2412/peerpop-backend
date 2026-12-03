import { MessageCircle, SquarePen } from "lucide-react";
import { EmptyIcon } from "./empty-icon";
import Link from "next/link";
import type { Chat } from "@/lib/messages/data";
import { Avatar } from "./avatar";
import { CountBadge } from "./count-badge";
import { updatedLabel } from "./youtube-stats";

/** Chats where the other person spoke last (unread first) come before chats waiting on them; newest first within each. */
function sortForReplies(chats: Chat[]) {
  const rank = (c: Chat) => (c.unread > 0 ? 0 : c.last_from_me ? 2 : 1);
  return [...chats].sort((a, b) => rank(a) - rank(b) || Date.parse(b.last_at) - Date.parse(a.last_at));
}

/** The list of chats: replies waiting for you on top, then the rest. `active` is the handle of the open chat. */
export function InboxList({ chats, active, now }: { chats: Chat[]; active?: string; now: number }) {
  if (chats.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-12 text-center text-muted">
        <EmptyIcon icon={MessageCircle} />
        <p className="font-semibold text-ink">No messages yet</p>
        <p className="max-w-xs text-sm">
          Open one of your{" "}
          <Link href="/network" className="font-semibold text-brand-ink hover:underline">
            connections
          </Link>{" "}
          and tap Message to start a chat.
        </p>
      </div>
    );
  }
  const sorted = sortForReplies(chats);
  const replies = sorted.filter((c) => !c.last_from_me);
  const rest = sorted.filter((c) => c.last_from_me);
  return (
    <div className="flex flex-col gap-1">
      {replies.length > 0 && (
        <>
          <p className="flex justify-between px-4 pt-2 text-xs font-semibold text-muted">
            Replies for you <span className="tabular-nums">{replies.length}</span>
          </p>
          <ChatRows chats={replies} active={active} now={now} reply />
        </>
      )}
      {rest.length > 0 && (
        <>
          {replies.length > 0 && <p className="px-4 pt-3 text-xs font-semibold text-muted">Waiting for their reply</p>}
          <ChatRows chats={rest} active={active} now={now} />
        </>
      )}
    </div>
  );
}

/** The chat list as one card with its own scroll, the left half of Messages. */
export function InboxPane({ chats, active, now, className = "" }: { chats: Chat[]; active?: string; now: number; className?: string }) {
  return (
    <section className={`card flex flex-col overflow-hidden lg:h-[calc(100dvh-150px)] ${className}`}>
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h1 className="text-xl font-semibold tracking-tight">Messages</h1>
        <Link href="/network" className="btn-ghost btn-sm" aria-label="Start a chat with a connection">
          <SquarePen size={16} /> New
        </Link>
      </header>
      <div className="flex-1 overflow-y-auto py-1">
        <InboxList chats={chats} active={active} now={now} />
      </div>
    </section>
  );
}

function ChatRows({ chats, active, now, reply = false }: { chats: Chat[]; active?: string; now: number; reply?: boolean }) {
  return (
    <ul className="flex flex-col">
      {chats.map((c) => (
        <li key={c.other_id}>
          <Link
            href={`/messages/${c.handle}`}
            className={`relative flex items-center gap-3 px-4 py-2.5 transition-colors ${c.handle === active ? "bg-brand-soft before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-brand" : "hover:bg-sunken"}`}
          >
            <span className="relative shrink-0">
              <Avatar path={c.photo_path} name={c.display_name} size={44} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className={`truncate ${c.unread ? "font-bold" : "font-semibold"}`}>{c.display_name}</span>
                <span className="shrink-0 text-xs text-muted">{updatedLabel(c.last_at, now)}</span>
              </span>
              <span className="flex items-center gap-2">
                <span className={`flex-1 truncate text-sm ${c.unread ? "font-semibold text-ink" : reply ? "text-ink" : "text-muted"}`}>
                  {c.last_from_me && "You: "}
                  {c.last_body}
                </span>
                <CountBadge count={c.unread} label={`${c.unread} new`} />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
