"use client";

import { Ban, MessageCircle, SendHorizontal, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { deleteGroupMessage, markGroupChatRead, sendGroupMessage } from "@/app/groups/actions";
import type { GroupMessage } from "@/lib/groups/chat";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "./avatar";
import { LinkedText } from "./linked-text";

// Always Indian time, so the server and the browser print the same thing.
const timeFormat = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const dayFormat = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

const DELETE_WINDOW_MS = 60 * 60 * 1000;
/** Messages from the same person within this long sit together, with one name above and one time under. */
const RUN_MS = 5 * 60 * 1000;

export type ChatPerson = { handle: string; name: string; photo: string | null };

/** A group's chat: every member talks together, live. Tap a name to open their profile or message them alone. */
export function GroupChat({
  me,
  groupId,
  groupName,
  isAdmin,
  people,
  initial,
}: {
  me: string;
  groupId: string;
  groupName: string;
  isAdmin: boolean;
  /** Members by user id, for names and photos on messages. */
  people: Record<string, ChatPerson>;
  initial: GroupMessage[];
}) {
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  // The member whose name was tapped: shows "View profile" and "Message privately".
  const [person, setPerson] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLElement>(null);

  // Phones: bring the chat to the top of the screen, so the typing box sits right above the bottom menu.
  useEffect(() => {
    if (window.innerWidth < 1024) box.current?.scrollIntoView({ block: "start" });
  }, []);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages.length]);

  useEffect(() => {
    void markGroupChatRead(groupId);
    const supabase = createClient();
    const channel = supabase
      .channel(`group-chat-${groupId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "group_messages", filter: `group_id=eq.${groupId}` }, (payload) => {
        const m = payload.new as GroupMessage;
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        if (m.sender_id !== me) void markGroupChatRead(groupId);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "group_messages", filter: `group_id=eq.${groupId}` }, (payload) => {
        const m = payload.new as GroupMessage;
        setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, ...m } : x)));
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [groupId, me]);

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    const result = await sendGroupMessage(groupId, body);
    setSending(false);
    if (result.error || !result.message) return setError(result.error ?? "Couldn't send. Please try again.");
    setText("");
    setMessages((prev) => (prev.some((x) => x.id === result.message!.id) ? prev : [...prev, result.message!]));
  }

  function pick(m: GroupMessage) {
    if (m.deleted_at) return;
    const mine = m.sender_id === me;
    if (!mine && !isAdmin) return;
    if (picked === m.id) return setPicked(null);
    setError(null);
    if (mine && !isAdmin && Date.now() - Date.parse(m.created_at) > DELETE_WINDOW_MS)
      return setError("Messages can only be deleted within 1 hour of sending.");
    setPicked(m.id);
  }

  async function remove(id: string) {
    if (deleting) return;
    setDeleting(true);
    const result = await deleteGroupMessage(id);
    setDeleting(false);
    setPicked(null);
    if (result.error) return setError(result.error);
    setMessages((prev) => prev.map((x) => (x.id === id ? { ...x, body: "This message was deleted", deleted_at: new Date().toISOString() } : x)));
  }

  return (
    <section ref={box} className="card flex h-[calc(100dvh-190px)] min-h-[380px] scroll-mt-[76px] flex-col overflow-hidden p-0 lg:h-[calc(100dvh-260px)] lg:min-h-[420px]">
      <div ref={list} className="flex flex-1 flex-col overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="m-auto flex max-w-sm flex-col items-center gap-2 text-center">
            <MessageCircle size={28} className="text-muted" aria-hidden />
            <p className="font-semibold text-ink">Start the group chat</p>
            <p className="text-sm text-muted">Everyone in {groupName} can read and reply here. Say hi!</p>
          </div>
        )}
        {messages.map((m, i) => {
          const mine = m.sender_id === me;
          const who = people[m.sender_id];
          const at = new Date(m.created_at);
          const day = dayFormat.format(at);
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const newDay = !prev || dayFormat.format(new Date(prev.created_at)) !== day;
          const sameRun = (a?: GroupMessage, b?: GroupMessage) =>
            !!a && !!b && a.sender_id === b.sender_id && dayFormat.format(new Date(a.created_at)) === dayFormat.format(new Date(b.created_at)) && Date.parse(b.created_at) - Date.parse(a.created_at) < RUN_MS;
          const startsRun = newDay || !sameRun(prev, m);
          const endsRun = !sameRun(m, next);
          const time = timeFormat.format(at);
          const name = who?.name ?? "Member";
          return (
            <div key={m.id} className={`flex flex-col ${i === 0 ? "" : startsRun ? "mt-3" : "mt-0.5"}`}>
              {newDay && (
                <p className="mb-3 flex items-center gap-3 text-xs font-medium text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{day}</p>
              )}
              <div className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}>
                {!mine &&
                  (endsRun && who ? (
                    <button type="button" onClick={() => setPerson(person === m.sender_id ? null : m.sender_id)} aria-label={`${name}: options`} className="shrink-0">
                      <Avatar path={who.photo} name={who.name} size={28} />
                    </button>
                  ) : (
                    <span className="w-7 shrink-0" aria-hidden />
                  ))}
                <div className={`flex max-w-[min(80%,520px)] flex-col ${mine ? "items-end" : "items-start"}`}>
                  {!mine && startsRun && (
                    <button
                      type="button"
                      onClick={() => who && setPerson(person === m.sender_id ? null : m.sender_id)}
                      className="mb-0.5 px-1 text-xs font-semibold text-ink hover:underline"
                    >
                      {name}
                    </button>
                  )}
                  {m.deleted_at ? (
                    <div className="flex items-center gap-1.5 rounded-2xl border border-line px-4 py-2 text-sm text-muted italic">
                      <Ban size={14} aria-hidden />
                      {mine ? "You deleted this message" : "This message was deleted"}
                    </div>
                  ) : (
                    <div
                      onClick={mine || isAdmin ? () => pick(m) : undefined}
                      title={mine || isAdmin ? `${time}. Tap to delete` : time}
                      className={`rounded-2xl px-4 py-2 text-base leading-snug break-words whitespace-pre-wrap ${
                        mine ? `bg-brand text-ink ${endsRun ? "rounded-br-md" : ""}` : `bg-sunken text-ink ${endsRun ? "rounded-bl-md" : ""}`
                      } ${mine || isAdmin ? "cursor-pointer" : ""} ${picked === m.id ? "ring-2 ring-ink/70" : ""}`}
                    >
                      <LinkedText text={m.body} />
                      {endsRun && <span className={`mt-0.5 block text-right text-xs tabular-nums ${mine ? "text-ink/60" : "text-muted"}`}>{time}</span>}
                    </div>
                  )}
                </div>
              </div>
              {person === m.sender_id && endsRun && who && (
                <div className="mt-1.5 ml-9 flex flex-wrap gap-2">
                  <Link href={`/creators/${who.handle}`} className="btn-secondary btn-sm">
                    View profile
                  </Link>
                  <Link href={`/messages/${who.handle}`} className="btn-primary btn-sm">
                    <MessageCircle size={14} aria-hidden /> Message privately
                  </Link>
                </div>
              )}
              {picked === m.id && (
                <div className={`mt-1 flex items-center gap-2 ${mine ? "self-end" : "ml-9 self-start"}`}>
                  <button type="button" onClick={() => setPicked(null)} className="btn-ghost btn-sm">
                    Cancel
                  </button>
                  <button type="button" onClick={() => void remove(m.id)} disabled={deleting} className="btn-secondary btn-sm text-danger hover:bg-danger-soft">
                    <Trash2 size={14} aria-hidden />
                    {deleting ? "Deleting…" : "Delete for everyone"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex items-end gap-2 border-t border-line p-3"
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          rows={1}
          maxLength={2000}
          placeholder="Message the group"
          aria-label="Message the group"
          className="input max-h-32 min-h-11 flex-1 resize-none py-2.5"
        />
        <button type="submit" disabled={sending || !text.trim()} aria-label="Send" className="btn-primary h-11 w-11 shrink-0 p-0">
          <SendHorizontal size={18} />
        </button>
      </form>
      {error && <p className="px-4 pb-3 text-sm text-danger">{error}</p>}
    </section>
  );
}
