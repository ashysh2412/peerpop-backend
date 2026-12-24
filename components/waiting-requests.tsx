import Link from "next/link";
import { acceptInterest, declineInterest } from "@/app/collabs/actions";
import { acceptConnection, declineConnection } from "@/app/network/actions";
import type { getWaitingInterests } from "@/lib/collabs/data";
import type { getWaitingRequests } from "@/lib/connections/data";
import { Avatar } from "./avatar";

type Requests = Awaited<ReturnType<typeof getWaitingRequests>>;
type Interests = Awaited<ReturnType<typeof getWaitingInterests>>;

/** Rows shown in the box; the rest are one tap away on "See all". */
const SHOWN = 3;

type Row = {
  key: string;
  id: string;
  person: { handle: string; display_name: string; photo_path: string | null };
  line: string;
  at: string;
  accept: (form: FormData) => Promise<void>;
  decline: (form: FormData) => Promise<void>;
};

/**
 * "3 creators are waiting for your reply" at the top of Home: connect requests and "I'm in" on
 * your collabs, each with Accept and Decline right there, so nobody waits on an answer.
 * Sends no messages. Renders nothing when nobody is waiting.
 */
export function WaitingRequests({ requests, interests }: { requests: Requests; interests: Interests }) {
  const rows: Row[] = [
    ...interests.interests.map((i) => ({
      key: `i-${i.id}`,
      id: i.id,
      person: i.person,
      line: `I'm in: ${i.title}`,
      at: i.created_at,
      accept: acceptInterest,
      decline: declineInterest,
    })),
    ...requests.requests.map((r) => ({
      key: `c-${r.id}`,
      id: r.id,
      person: r.profile,
      line: r.message ? `“${r.message}”` : "Wants to connect with you",
      at: r.created_at,
      accept: acceptConnection,
      decline: declineConnection,
    })),
  ]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, SHOWN);
  if (rows.length === 0) return null;

  const total = requests.total + interests.total;
  const first = rows[0].person.display_name.split(" ")[0];
  // "See all" goes where most of the waiting is.
  const seeAll = interests.total >= requests.total ? "/collabs?mine=1" : "/network?tab=received";
  return (
    <section className="card flex flex-col gap-3 border-2 border-brand p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-notify" aria-hidden />
          {total === 1 ? `${first} is waiting for your reply` : `${total} creators are waiting for your reply`}
        </h2>
        {total > rows.length && (
          <Link href={seeAll} className="shrink-0 text-xs font-semibold text-brand-ink hover:underline">
            See all
          </Link>
        )}
      </div>
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-3">
            <Link href={`/creators/${r.person.handle}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar path={r.person.photo_path} name={r.person.display_name} size={40} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold hover:underline">{r.person.display_name}</span>
                <span className="block truncate text-xs text-muted">{r.line}</span>
              </span>
            </Link>
            <form action={r.decline} className="shrink-0">
              <input type="hidden" name="id" value={r.id} />
              <button className="btn-ghost btn-sm px-2 text-muted">Decline</button>
            </form>
            <form action={r.accept} className="shrink-0">
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="chat" value={r.person.handle} />
              <button className="btn-primary btn-sm">Accept</button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Home: everyone waiting on you as ONE tappable strip (faces + "Sneha and 2 others are waiting"),
 * instead of a box of rows. Accept/Decline happen on Network (or My collabs for "I'm in").
 */
export function WaitingStrip({ requests, interests }: { requests: Requests; interests: Interests }) {
  const people = [
    ...requests.requests.map((r) => ({ key: `c-${r.id}`, person: r.profile, at: r.created_at })),
    ...interests.interests.map((i) => ({ key: `i-${i.id}`, person: i.person, at: i.created_at })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  if (people.length === 0) return null;
  const total = requests.total + interests.total;
  const first = people[0].person.display_name.split(" ")[0];
  const href = interests.total > requests.total ? "/collabs?mine=1" : "/network?tab=received";
  const what = requests.total && interests.total ? "waiting for your reply" : requests.total ? (total === 1 ? "wants to connect" : "want to connect") : total === 1 ? "is in on your project" : "are in on your project";
  return (
    <Link href={href} className="flex items-center gap-3 rounded-2xl border-2 border-brand bg-card px-3 py-2.5 shadow-sm transition hover:bg-sunken">
      <span className="flex shrink-0 -space-x-2" aria-hidden>
        {people.slice(0, 3).map((p) => (
          <span key={p.key} className="rounded-full ring-2 ring-card">
            <Avatar path={p.person.photo_path} name={p.person.display_name} size={28} />
          </span>
        ))}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm">
        <span className="font-semibold">{total === 1 ? first : `${first} and ${total - 1} other${total === 2 ? "" : "s"}`}</span> {what}
      </span>
      <span className="shrink-0 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-ink">Review</span>
    </Link>
  );
}
