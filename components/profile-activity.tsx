import { Check, ChevronRight, Circle, PartyPopper, UserPlus } from "lucide-react";
import Link from "next/link";
import type { StarterSteps } from "@/lib/feed/data";
import type { Chat } from "@/lib/messages/data";
import { Avatar } from "./avatar";
import { CollabIcon } from "./brand-icons";
import { CountBadge } from "./count-badge";
import { updatedLabel } from "./youtube-stats";

type Request = { profile: { handle: string; display_name: string; photo_path: string | null } };
type MyCollab = { id: string; title: string; waiting: number };

const ROW = "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-sunken";

/**
 * The right-hand column on your own profile: what's happening around you right now
 * (people waiting on you, replies, your live collabs), then what's left to set up.
 */
export function ProfileActivity({
  requests,
  replies,
  collabs,
  steps,
  now,
}: {
  requests: { total: number; requests: Request[] };
  replies: Chat[];
  collabs: MyCollab[];
  steps: StarterSteps;
  now: number;
}) {
  const quiet = requests.total === 0 && replies.length === 0 && collabs.length === 0;
  const todo = [
    { done: steps.photo, label: "Add a profile photo", href: "/settings/profile" },
    { done: steps.video, label: "Pin a video of your work", href: "/settings/profile#videos" },
    { done: steps.post, label: "Write your first post", href: "/home?tab=feed#compose" },
    { done: steps.connections >= 3, label: "Connect with 3 creators", href: "/creators" },
  ];
  const doneCount = todo.filter((t) => t.done).length;

  return (
    <aside className="flex flex-col gap-4">
      <section className="card overflow-hidden">
        <h2 className="px-4 pt-4 pb-2 text-base font-semibold">Your activity</h2>
        {quiet ? (
          <p className="flex items-center gap-2 px-4 pb-4 text-sm text-muted">
            <PartyPopper size={16} className="shrink-0 text-brand-ink" /> All caught up. Nobody is waiting on you.
          </p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {requests.total > 0 && (
              <li>
                <Link href="/network" className={ROW}>
                  <span className="flex shrink-0 -space-x-2">
                    {requests.requests.slice(0, 3).map((r) => (
                      <span key={r.profile.handle} className="rounded-full ring-2 ring-card">
                        <Avatar path={r.profile.photo_path} name={r.profile.display_name} size={28} />
                      </span>
                    ))}
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="font-semibold">{requests.requests[0]?.profile.display_name.split(" ")[0]}</span>
                    {requests.total > 1 ? ` and ${requests.total - 1} more want` : " wants"} to connect
                  </span>
                  <UserPlus size={16} className="shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            )}
            {replies.map((c) => (
              <li key={c.other_id}>
                <Link href={`/messages/${c.handle}`} className={ROW}>
                  <Avatar path={c.photo_path} name={c.display_name} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate font-semibold">{c.display_name} replied</span>
                      <span className="shrink-0 text-xs text-muted">{updatedLabel(c.last_at, now)}</span>
                    </span>
                    <span className="block truncate text-sm text-muted">{c.last_body}</span>
                  </span>
                  <CountBadge count={c.unread} label={`${c.unread} new`} />
                </Link>
              </li>
            ))}
            {collabs.map((c) => (
              <li key={c.id}>
                <Link href={`/collabs/${c.id}`} className={ROW}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
                    <CollabIcon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{c.title}</span>
                    <span className="block text-xs text-muted">
                      {c.waiting > 0 ? `${c.waiting} ${c.waiting === 1 ? "person" : "people"} interested` : "Live, no one yet"}
                    </span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {doneCount < todo.length && (
        <section className="card flex flex-col gap-3 p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold">Finish your profile</h2>
            <span className="text-sm text-muted tabular-nums">
              {doneCount} of {todo.length}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-sunken">
            <div className="h-full rounded-full bg-brand" style={{ width: `${(doneCount / todo.length) * 100}%` }} />
          </div>
          <ul className="flex flex-col gap-1 text-sm">
            {todo.map((t) =>
              t.done ? (
                <li key={t.label} className="flex items-center gap-2 py-1 text-muted line-through decoration-line">
                  <Check size={16} className="shrink-0 text-success" /> {t.label}
                </li>
              ) : (
                <li key={t.label}>
                  <Link href={t.href} className="-mx-2 flex items-center gap-2 rounded-lg px-2 py-1 font-medium hover:bg-sunken">
                    <Circle size={16} className="shrink-0 text-field" /> {t.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </section>
      )}
    </aside>
  );
}
