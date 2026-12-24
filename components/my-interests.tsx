import { Handshake, MessageCircle } from "lucide-react";
import Link from "next/link";
import { CITIES, labelFor } from "@/lib/catalog";
import type { MyInterest } from "@/lib/collabs/data";
import { EmptyIcon } from "./empty-icon";

const DAY = 24 * 3600 * 1000;

function ago(iso: string, now: number) {
  const days = Math.floor((now - Date.parse(iso)) / DAY);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}

/** The "My I'm in" tab: every collab you joined, grouped by the poster's answer. Shows only; sends nothing. */
export function MyInterests({ interests, now }: { interests: MyInterest[]; now: number }) {
  if (interests.length === 0) {
    return (
      <div className="empty">
        <EmptyIcon icon={Handshake} />
        <p className="font-semibold text-ink">You haven&apos;t joined a project yet</p>
        <p className="text-sm">Tap &ldquo;I&apos;m in&rdquo; on a project you like. You&apos;ll see the answer here.</p>
        <Link href="/collabs" className="btn-primary btn-sm mt-1">
          Browse projects
        </Link>
      </div>
    );
  }
  const accepted = interests.filter((i) => i.status === "accepted");
  const waiting = interests.filter((i) => i.status === "pending");
  const declined = interests.filter((i) => i.status === "declined");
  const by = (i: MyInterest) =>
    [`by ${i.post.author!.display_name}`, i.post.city_slug ? labelFor(CITIES, i.post.city_slug) : "Online"].join(" · ");

  return (
    <div className="flex flex-col gap-4">
      {accepted.length > 0 && (
        <section className="card flex flex-col gap-3 border-2 border-brand p-4">
          <h2 className="text-sm font-semibold">Accepted 🎉</h2>
          <ul className="flex flex-col gap-3">
            {accepted.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3">
                <Link href={`/collabs/${i.post.id}`} className="min-w-0 flex-1">
                  <span className="block truncate font-semibold hover:underline">{i.post.title}</span>
                  <span className="block truncate text-sm text-muted">{by(i)}</span>
                </Link>
                <Link href={`/messages/${i.post.author!.handle}`} className="btn-dark btn-sm shrink-0">
                  <MessageCircle size={14} /> Chat kholo
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {waiting.length > 0 && (
        <section className="card flex flex-col gap-3 p-4">
          <h2 className="text-sm font-semibold">Waiting for reply · {waiting.length}</h2>
          <ul className="flex flex-col gap-3">
            {waiting.map((i) => (
              <li key={i.id}>
                <Link href={`/collabs/${i.post.id}`} className="block">
                  <span className="block truncate font-semibold hover:underline">{i.post.title}</span>
                  <span className="block truncate text-sm text-muted">
                    {by(i)} · sent {ago(i.created_at, now)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {declined.length > 0 && (
        <section className="card flex flex-col gap-3 p-4">
          <h2 className="text-sm font-semibold text-muted">Went with someone else</h2>
          <ul className="flex flex-col gap-2">
            {declined.map((i) => (
              <li key={i.id} className="truncate text-sm text-muted">
                {i.post.title}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
