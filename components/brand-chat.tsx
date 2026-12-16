"use client";

import { ArrowLeft, SendHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fetchBrandMessages, sendBrandMessage } from "@/app/brand/actions";
import type { BrandMessage } from "@/lib/brand-collabs/data";
import { Avatar } from "./avatar";
import { LinkedText } from "./linked-text";

const timeFormat = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const dayFormat = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** How often an open chat checks for new messages. */
const POLL_MS = 6000;

type Other = { name: string; photo: string | null; sub?: string; /** Their profile, when there is one to open. */ href?: string | null };

/**
 * A chat between a brand/agency and a creator. Looks like the creator chats; new messages
 * from the other side show up within a few seconds.
 */
export function BrandChat({
  me,
  orgId,
  creatorId,
  other,
  initial,
  back,
  starters = [],
}: {
  me: string;
  orgId: string;
  creatorId: string;
  other: Other;
  initial: BrandMessage[];
  back: string;
  starters?: string[];
}) {
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const last = useRef(initial.at(-1)?.created_at ?? new Date(0).toISOString());

  useEffect(() => {
    document.documentElement.classList.add("chat-open");
    return () => document.documentElement.classList.remove("chat-open");
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
    const end = messages.at(-1)?.created_at;
    if (end && end > last.current) last.current = end;
  }, [messages]);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      const fresh = await fetchBrandMessages(orgId, creatorId, last.current).catch(() => []);
      if (stop || fresh.length === 0) return;
      setMessages((prev) => [...prev, ...fresh.filter((m) => !prev.some((x) => x.id === m.id))]);
    };
    const timer = setInterval(() => void tick(), POLL_MS);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [orgId, creatorId]);

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    const result = await sendBrandMessage(orgId, creatorId, body);
    setSending(false);
    if (result.error || !result.message) return setError(result.error ?? "Couldn't send. Please try again.");
    setText("");
    setMessages((prev) => [...prev, result.message!]);
  }

  const head = (
    <>
      <Avatar path={other.photo} name={other.name} size={40} />
      <span className="min-w-0">
        <span className="block truncate font-semibold">{other.name}</span>
        {other.sub && <span className="block truncate text-xs text-muted">{other.sub}</span>}
      </span>
    </>
  );

  return (
    <section data-chat-screen className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-card md:static md:z-auto md:h-[calc(100dvh-150px)] md:min-h-[420px] md:rounded-2xl md:border md:border-line md:shadow-[0_1px_2px_rgba(16,15,25,0.04)]">
      <header className="flex items-center gap-3 border-b border-line px-4 pt-[max(env(safe-area-inset-top),12px)] pb-3 md:py-3">
        <Link href={back} className="-ml-1 flex h-9 w-9 items-center justify-center rounded-full hover:bg-sunken" aria-label="Back">
          <ArrowLeft size={20} />
        </Link>
        {other.href ? (
          <Link href={other.href} className="flex min-w-0 items-center gap-3 hover:underline">
            {head}
          </Link>
        ) : (
          <span className="flex min-w-0 items-center gap-3">{head}</span>
        )}
      </header>

      <div className="flex flex-1 flex-col overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="m-auto flex max-w-sm flex-col items-center gap-3 text-center">
            <p className="text-sm text-muted">Start the chat with {other.name.split(" ")[0]}.{starters.length > 0 && " Tap one to use it:"}</p>
            {starters.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2">
                {starters.map((t) => (
                  <button key={t} type="button" onClick={() => setText(t)} className="chip h-auto min-h-8 px-3 py-1 text-sm text-ink hover:bg-line">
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
          const newDay = i === 0 || dayFormat.format(new Date(messages[i - 1].created_at)) !== day;
          return (
            <div key={m.id} className={`flex flex-col ${i === 0 ? "" : "mt-2"}`}>
              {newDay && (
                <p className="mb-3 flex items-center gap-3 text-xs font-medium text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{day}</p>
              )}
              <div
                className={`max-w-[min(80%,520px)] rounded-2xl px-4 py-2 text-base leading-snug break-words whitespace-pre-wrap ${
                  mine ? "self-end rounded-br-md bg-brand text-ink" : "self-start rounded-bl-md bg-sunken text-ink"
                }`}
              >
                <LinkedText text={m.body} />
                <span className={`mt-0.5 block text-right text-xs tabular-nums ${mine ? "text-ink/60" : "text-muted"}`}>{timeFormat.format(at)}</span>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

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
        <button type="submit" disabled={sending || !text.trim()} aria-label="Send" className="btn-primary h-11 w-11 shrink-0 p-0">
          <SendHorizontal size={18} />
        </button>
      </form>
      {error && <p className="px-4 pb-3 text-sm text-danger">{error}</p>}
    </section>
  );
}
