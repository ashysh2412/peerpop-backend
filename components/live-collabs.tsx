import { ArrowRight } from "lucide-react";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { getPublicCollabs, PUBLIC_COLLABS_TAG, PUBLIC_MIN } from "@/lib/collabs/public";
import { Avatar } from "./avatar";
import { CollabFacts, CollabTypeTag } from "./collab-facts";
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

/** First-screen chip that jumps down to the box. Hidden when there's nothing to show. */
export async function LiveCollabsChip() {
  const { collabs } = await cachedCollabs();
  if (collabs.length < PUBLIC_MIN) return null;
  return (
    <a
      href="#live-collabs"
      className="flex rotate-1 items-center gap-2 rounded-full border-2 border-ink bg-card px-3 py-1 text-[13px] font-bold shadow-[3px_3px_0_var(--ink)] transition hover:rotate-0"
    >
      <Dot size={2.5} /> Live Collabs · {collabs.length} open
    </a>
  );
}

export async function LiveCollabs() {
  const { now, collabs } = await cachedCollabs();
  if (collabs.length < PUBLIC_MIN) return null;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="flex items-center gap-2.5 rounded-full border-2 border-ink bg-card px-4 py-1.5 text-sm font-bold shadow-[3px_3px_0_var(--ink)]">
          <Dot />
          Live Collabs
        </p>
        <h3 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Open collabs right now</h3>
        <p className="text-muted">Real posts from creators looking for a partner. Join free to say you&apos;re in.</p>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {collabs.map((c, i) => {
          const href = `/login?next=${encodeURIComponent(`/collabs/${c.id}`)}`;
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
                </div>
                <CollabTypeTag type={c.collab_type} />
                <h4 className="line-clamp-2 text-lg leading-snug font-semibold tracking-tight">{c.title}</h4>
                <CollabFacts collab={c} />
                <span className="btn-primary btn-sm mt-auto self-start">I&apos;m in</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="flex justify-center">
        <Link href={`/login?next=${encodeURIComponent("/collabs")}`} className="btn btn-lg border-2 border-ink bg-card shadow-[3px_3px_0_var(--ink)] transition hover:rotate-2">
          See all collabs <ArrowRight size={18} />
        </Link>
      </div>
    </div>
  );
}
