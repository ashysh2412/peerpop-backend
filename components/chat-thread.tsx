"use client";

import { ArrowLeft, Ban, Flag, SendHorizontal, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { deleteMessage, markRead, sendMessage } from "@/app/messages/actions";
import type { Message } from "@/lib/messages/data";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "./avatar";
import { LinkedText } from "./linked-text";

// Always Indian time, so the server and the browser print the same thing.
const timeFormat = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});
const dayFormat = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Asia/Kolkata",
});

/** A sender can delete their own message for everyone within this long (the database checks it too). */
const DELETE_WINDOW_MS = 60 * 60 * 1000;
function stillDeletable(createdAt: string) {
  return Date.now() - new Date(createdAt).getTime() <= DELETE_WINDOW_MS;
}

type Other = { id: string; handle: string; name: string; photo: string | null; /** City and what they do, under the name. */ sub?: string };

/** Messages from the same person within this long sit together as one run, with one time under the last. */
const RUN_MS = 5 * 60 * 1000;

const STARTERS = ["Loved your last reel!", "Want to collab on something?", "Are you shooting this weekend?"];

/** The automatic "accepted for the collab" note is sent from the poster's account, but they didn't write it. */
const isAutoNote = (body: string) => body.startsWith("🎉 ") && body.includes("– Team Peerpop");

/** One conversation. New messages from the other person arrive live. */
export function ChatThread({
  me,
  other,
  initial,
  canSend,
  starters,
}: {
  me: string;
  other: Other;
  initial: Message[];
  canSend: boolean;
  /** One-tap first lines, built from both profiles. They only fill the box: the member presses Send.
   * Without them (chats with the Peerpop account) an empty chat shows the general lines and nothing else. */
  starters?: string[];
}) {
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The message whose "Delete for everyone" option is open.
  const [picked, setPicked] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  // Phones: the chat fills the screen, so the page under it stays still, but only while the chat is
  // shown. Next.js keeps a chat you left hidden in the page, so this can't be a CSS :has() rule.
  useEffect(() => {
    document.documentElement.classList.add("chat-open");
    return () => document.documentElement.classList.remove("chat-open");
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`messages-${me}-${other.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${me}`,
        },
        (payload) => {
          const m = payload.new as Message;
          if (m.sender_id !== other.id) return;
          setMessages((prev) =>
            prev.some((x) => x.id === m.id) ? prev : [...prev, m],
          );
          void markRead(other.id);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${me}`,
        },
        (payload) => {
          // They deleted a message for everyone.
          const m = payload.new as Message;
          if (m.sender_id !== other.id || !m.deleted_at) return;
          setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, ...m } : x)));
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [me, other.id]);

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    const result = await sendMessage(other.id, body);
    setSending(false);
    if (result.error || !result.message)
      return setError(result.error ?? "Couldn't send. Please try again.");
    setText("");
    setMessages((prev) => [...prev, result.message!]);
  }

  function pick(m: Message) {
    if (m.sender_id !== me || m.deleted_at) return;
    if (picked === m.id) return setPicked(null);
    setError(null);
    if (!stillDeletable(m.created_at))
      return setError("Messages can only be deleted within 1 hour of sending.");
    setPicked(m.id);
  }

  async function remove(id: string) {
    if (deleting) return;
    setDeleting(true);
    const result = await deleteMessage(id);
    setDeleting(false);
    setPicked(null);
    if (result.error) return setError(result.error);
    setMessages((prev) =>
      prev.map((x) =>
        x.id === id
          ? { ...x, body: "This message was deleted", deleted_at: new Date().toISOString() }
          : x,
      ),
    );
  }

  return (
    <section data-chat-screen className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-card md:static md:z-auto md:h-[calc(100dvh-150px)] md:min-h-[420px] md:rounded-2xl md:border md:border-line md:shadow-[0_1px_2px_rgba(16,15,25,0.04)]">
      <header className="flex items-center gap-3 border-b border-line px-4 pt-[max(env(safe-area-inset-top),12px)] pb-3 md:py-3">
        <Link
          href="/messages"
          className="-ml-1 flex h-9 w-9 items-center justify-center rounded-full hover:bg-sunken lg:hidden"
          aria-label="Back to messages"
        >
          <ArrowLeft size={20} />
        </Link>
        <Link
          href={`/creators/${other.handle}`}
          className="flex min-w-0 items-center gap-3 hover:underline"
        >
          <Avatar path={other.photo} name={other.name} size={40} />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{other.name}</span>
            {other.sub && <span className="block truncate text-xs text-muted">{other.sub}</span>}
          </span>
        </Link>
        <Link
          href={`/creators/${other.handle}/report`}
          className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-sunken hover:text-ink"
          aria-label={`Report or block ${other.name}`}
          title="Report or block"
        >
          <Flag size={17} />
        </Link>
      </header>

      <div className="flex flex-1 flex-col overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="m-auto flex max-w-sm flex-col items-center gap-3 text-center">
            <p className="text-sm text-muted">Start the chat with {other.name.split(" ")[0]}. Tap one to use it:</p>
            {canSend && (
              <div className="flex flex-wrap justify-center gap-2">
                {(starters ?? STARTERS).map((t) => (
                  <button key={t} type="button" onClick={() => setText(t)} className="rounded-2xl bg-sunken px-3.5 py-2 text-sm leading-snug text-ink transition hover:bg-line">
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {messages.map((m, i) => {
          const mine = m.sender_id === me;
          const at = new Date(m.created_at);
          const day = dayFormat.format(at);
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const newDay = !prev || dayFormat.format(new Date(prev.created_at)) !== day;
          const sameRun = (a?: Message, b?: Message) =>
            !!a && !!b && a.sender_id === b.sender_id && dayFormat.format(new Date(a.created_at)) === dayFormat.format(new Date(b.created_at)) && Date.parse(b.created_at) - Date.parse(a.created_at) < RUN_MS;
          const joinsPrev = !newDay && sameRun(prev, m);
          const endsRun = !sameRun(m, next);
          // Only the last bubble of a run gets the pointed corner and the time.
          const corner = endsRun ? (mine ? "rounded-br-md" : "rounded-bl-md") : "";
          const time = timeFormat.format(at);
          return (
            <div key={m.id} className={`flex flex-col ${i === 0 ? "" : joinsPrev ? "mt-0.5" : "mt-3"}`}>
              {newDay && (
                <p className="mb-3 flex items-center gap-3 text-xs font-medium text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
                  {day}
                </p>
              )}
              {m.deleted_at ? (
                <div
                  className={`flex max-w-[min(80%,520px)] items-center gap-1.5 rounded-2xl border border-line px-4 py-2 text-sm text-muted italic ${corner} ${mine ? "self-end" : "self-start"}`}
                >
                  <Ban size={14} aria-hidden />
                  {mine ? "You deleted this message" : "This message was deleted"}
                </div>
              ) : (
                <div
                  onClick={mine ? () => pick(m) : undefined}
                  title={mine ? `${time}. Tap to delete` : time}
                  className={`max-w-[min(80%,520px)] rounded-2xl px-4 py-2 text-base leading-snug break-words whitespace-pre-wrap ${corner} ${
                    mine ? `cursor-pointer self-end bg-brand text-ink ${picked === m.id ? "ring-2 ring-ink/70" : ""}` : "self-start bg-sunken text-ink"
                  }`}
                >
                  <LinkedText text={m.body} />
                  {endsRun && <span className={`mt-0.5 block text-right text-xs tabular-nums ${mine ? "text-ink/60" : "text-muted"}`}>{time}</span>}
                </div>
              )}
              {picked === m.id && (
                <div className="mt-1 flex items-center gap-2 self-end">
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
        <div ref={bottom} />
      </div>

      {canSend && messages.length > 0 && !text && !messages.some((m) => m.sender_id === me && !isAutoNote(m.body)) && !!starters?.length && (
        // They've talked (or the chat opened with the collab note) but you haven't yet: offer a first line.
        <div className="flex flex-col gap-2 border-t border-line px-3 pt-3">
          <p className="text-xs font-medium text-muted">Tap one to start:</p>
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {starters.map((t) => (
              <button key={t} type="button" onClick={() => setText(t)} className="w-[240px] shrink-0 rounded-2xl bg-sunken px-3 py-2 text-left text-sm leading-snug text-ink transition hover:bg-line">
                {t}
              </button>
            ))}
          </div>
        </div>
      )}
      {canSend ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="flex items-end gap-2 border-t border-line p-3 pb-[max(env(safe-area-inset-bottom),12px)] md:pb-3"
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
            placeholder="Write a message"
            aria-label="Message"
            className="input max-h-32 min-h-11 flex-1 resize-none py-2.5"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label="Send"
            className="btn-primary h-11 w-11 shrink-0 p-0"
          >
            <SendHorizontal size={18} />
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-3 border-t border-line p-4 pb-[max(env(safe-area-inset-bottom),16px)] text-center text-sm text-muted md:pb-4">
          You can message {other.name.split(" ")[0]} once you&apos;re connected.
          <Link href={`/creators/${other.handle}`} className="btn-primary btn-sm">
            Send a connect request
          </Link>
        </div>
      )}
      {error && <p className="px-4 pb-3 text-sm text-danger">{error}</p>}
    </section>
  );
}
