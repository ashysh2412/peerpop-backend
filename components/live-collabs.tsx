import { ArrowRight } from "lucide-react";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { getPublicCollabs, PUBLIC_COLLABS_TAG, PUBLIC_MIN } from "@/lib/collabs/public";
import { Avatar } from "./avatar";
import { CollabFacts, CollabTypeTag } from "./collab-facts";
import { RepliesFast } from "./replies-fast";
import { closesLabel } from "@/lib/collabs/open-days";
import { updatedLabel } from "./youtube-stats";

/**
 * Real open collabs on the signed-out homepage, so visitors see what's happening and sign up.
 * Every click goes to sign-in, then on to that collab. Hidden when there are too few.
 */
function currentTime() {
  return Date.now();
}

async function cachedCollabs() {
  "use cache";
  // Refreshed right away when a collab is posted, closed or deleted; every 5 minutes for the rest
  // (expired posts, profiles turned private).
  cacheTag(PUBLIC_COLLABS_TAG);
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  const now = currentTime();
  return { now, collabs: await getPublicCollabs(new Date(now).toISOString()) };
}

function Dot({ size = 3 }: { size?: 2.5 | 3 }) {
  const box = size === 3 ? "h-3 w-3" : "h-2.5 w-2.5";
  return (
    <span className={`relative flex ${box}`} aria-hidden>
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22c55e] opacity-75" />
      <span className={`relative inline-flex ${box} animate-pulse rounded-full bg-[#22c55e]`} />
    </span>
  );
}

export async function LiveCollabs({ header = true, more = true, board = false }: { header?: boolean; more?: boolean; board?: boolean } = {}) {
  const { now, collabs } = await cachedCollabs();
  if (collabs.length < PUBLIC_MIN) return null;
  if (board) return <LiveBoard collabs={collabs} now={now} />;
  return (
    <div className="flex flex-col gap-8">
      {header && (
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="flex items-center gap-2.5 rounded-full border-2 border-ink bg-card px-4 py-1.5 text-sm font-bold shadow-[3px_3px_0_var(--ink)]">
          <Dot />
          Live Projects
        </p>
        <h3 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Open projects right now</h3>
        <p className="text-muted">Real posts from creators looking for a partner. Join Peerpop to say you&apos;re in.</p>
      </div>
      )}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {collabs.map((c, i) => {
          const href = `/signup?next=${encodeURIComponent(`/collabs/${c.id}`)}`;
          return (
            <li key={c.id} className={i >= 3 ? "hidden sm:block" : ""}>
              <Link
                href={href}
                className="flex h-full flex-col gap-3 rounded-2xl border-2 border-ink bg-card p-5 shadow-[4px_4px_0_var(--ink)] transition hover:-translate-y-1"
              >
                <div className="flex items-center gap-2.5 text-sm">
                  <Avatar path={c.author.photo_path} name={c.author.first_name} size={32} />
                  <span className="min-w-0 truncate">
                    <span className="font-semibold">{c.author.first_name}</span>
                    <span className="text-muted"> · {updatedLabel(c.created_at, now)}</span>
                  </span>
                  {c.replies_fast && <RepliesFast className="ml-auto" />}
                </div>
                <CollabTypeTag type={c.collab_type} />
                <h4 className="line-clamp-2 text-lg leading-snug font-semibold tracking-tight">{c.title}</h4>
                <CollabFacts collab={c} />
                <span className="mt-auto flex items-center justify-between gap-2">
                  <span className="btn-primary btn-sm">I&apos;m in</span>
                  {closesLabel(c.closes_at, now) && <span className="text-xs font-medium text-muted">{closesLabel(c.closes_at, now)}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {more && (
      <div className="flex justify-center">
        <Link href={`/signup?next=${encodeURIComponent("/collabs")}`} className="btn btn-lg border-2 border-ink bg-card shadow-[3px_3px_0_var(--ink)] transition hover:rotate-2">
          See all projects <ArrowRight size={18} />
        </Link>
      </div>
      )}
    </div>
  );
}

type Collabs = Awaited<ReturnType<typeof getPublicCollabs>>;

/** The homepage's "Open your next door" board: one framed panel listing the real open collabs. */
function LiveBoard({ collabs, now }: { collabs: Collabs; now: number }) {
  return (
    <div className="overflow-hidden rounded-[1.75rem] border-[3px] border-ink bg-card shadow-[6px_6px_0_var(--ink)]">
      <div className="flex items-center justify-between gap-3 border-b-2 border-ink bg-ink px-5 py-3 text-white">
        <span className="flex items-center gap-2.5 text-sm font-bold tracking-wide">
          <Dot /> OPEN RIGHT NOW
        </span>
        <span className="text-xs text-white/70">Real projects posted on Peerpop</span>
      </div>
      <ul className="divide-y-2 divide-dashed divide-line">
        {collabs.map((c, i) => {
          const href = `/signup?next=${encodeURIComponent(`/collabs/${c.id}`)}`;
          const closes = closesLabel(c.closes_at, now);
          return (
            <li key={c.id} className={i >= 4 ? "hidden sm:block" : ""}>
              <Link href={href} className="flex flex-col gap-2 px-5 py-4 transition hover:bg-card-hover sm:flex-row sm:items-center sm:gap-4">
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar path={c.author.photo_path} name={c.author.first_name} size={40} />
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold">{c.author.first_name}</span>
                      <CollabTypeTag type={c.collab_type} />
                    </span>
                    <span className="line-clamp-2 font-semibold sm:line-clamp-1 tracking-tight">{c.title}</span>
                  </span>
                </span>
                <span className="flex items-center gap-3 sm:shrink-0">
                  {closes && <span className="text-xs font-medium text-muted">{closes}</span>}
                  <span className="btn-primary btn-sm">I&apos;m in</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
