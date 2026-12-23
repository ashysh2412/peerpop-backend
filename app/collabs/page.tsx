import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, Clapperboard, Handshake } from "lucide-react";
import { CollabFilters as FilterPills } from "@/components/collab-filters";
import { PostCollabButton } from "@/components/post-collab-button";
import { getProfileById } from "@/lib/profile/data";
import { getOwnOrganisation } from "@/lib/org/data";
import { EmptyIcon } from "@/components/empty-icon";
import Link from "next/link";
import { Suspense } from "react";
import { CollabCard } from "@/components/collab-card";
import { CITIES, NICHES, SKILLS, type Niche, type Skill } from "@/lib/catalog";
import { getCollabGaps } from "@/lib/collabs/ready";
import { COLLAB_TYPES, type CollabType } from "@/lib/collabs/structure";
import { getReplySpeeds } from "@/lib/collabs/reply-speeds";
import { getFits } from "@/lib/collabs/fit-data";
import { getOpenBrandCollabs } from "@/lib/brand-collabs/data";
import { COLLAB_PAGE, getMyCollabs, getMyInterests, isOpen, listCollabs, type CollabFilters } from "@/lib/collabs/data";
import { MyInterests } from "@/components/my-interests";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/supabase/session";
import { CollabsSkeleton } from "@/components/skeleton";
import { isV2 } from "@/lib/mock";
import { OpportunitiesTabs } from "@/components/mock-v2";

export const metadata: Metadata = { title: "Collabs · Peerpop" };

// Same tabs as Home: white bar, the chosen one in brand yellow.
const TAB_ON = "tab bg-brand font-semibold text-ink hover:text-ink";

function currentTime() {
  return Date.now();
}

function one(v: string | string[] | undefined) {
  return typeof v === "string" ? v : null;
}

export default function CollabsPage({ searchParams }: PageProps<"/collabs">) {
  return (
    <main className="page">
      <Suspense fallback={<CollabsSkeleton />}>
        <Collabs searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Collabs({ searchParams }: Pick<PageProps<"/collabs">, "searchParams">) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);
  const now = currentTime();
  // Brands and agencies can browse creator collabs, but posting and joining them is for creators.
  const brand = user ? await getOwnOrganisation(supabase, user.id) : null;
  const mine = one(params.mine) === "1" && user && !brand;
  const joined = one(params.tab) === "in" && user && !brand;
  const myPosts = user ? await getMyCollabs(supabase, user.id) : [];
  const myCity = user ? ((await getProfileById(supabase, user.id))?.city_slug ?? null) : null;
  const missing = user ? await getCollabGaps(supabase, user.id) : [];
  // Brand collabs this creator hasn't said "I'm in" to: the count on the Brand Collabs tab.
  const brandNew = user ? (await getOpenBrandCollabs(supabase)).filter((c) => !c.i_am_in).length : 0;

  const v2 = await isV2();
  // One full-width column; your own collabs live under the "My collabs" tab.
  const frame = (children: React.ReactNode) => (
    <div className="mx-auto w-full max-w-[1240px]">
      <div className="flex min-w-0 flex-col gap-5">
        {v2 && <OpportunitiesTabs brandCount={brandNew} />}
        <div className="flex flex-wrap items-end gap-4">
          <div className="mr-auto">
            {v2 ? <h2 className="text-lg font-semibold">Creator collabs</h2> : <h1 className="page-title">Collabs</h1>}
            <p className="mt-1 text-muted">
              {brand ? "What creators are making together right now. Tap one to see who's in it." : "Find a shoot to join, or post an idea and pick who joins you."}
            </p>
          </div>
          {brand ? (
            <Link href="/brand/new" className="btn-dark">
              Post a brand collab
            </Link>
          ) : (
            <PostCollabButton city={myCity} missing={missing} signedIn={!!user} />
          )}
        </div>
        {children}
      </div>
    </div>
  );

  const tabs = user && !brand && (
    <nav className="tabs self-start border border-line bg-card!">
      <Link href="/collabs" className={!mine && !joined ? TAB_ON : "tab"}>
        Browse
      </Link>
      <Link href="/collabs?mine=1" className={mine ? TAB_ON : "tab"}>
        My collabs
      </Link>
      {/* Where your own "I'm in" stand: accepted, waiting, or not this time (owner, 18 Dec). */}
      <Link href="/collabs?tab=in" className={joined ? TAB_ON : "tab"}>
        My I&apos;m in
      </Link>
      {/* Phones have no Brands in the top menu (and the bottom bar stays as it is), so Brand Collabs is a tab here too. */}
      {!v2 && (<Link href="/brands" className="tab inline-flex items-center gap-1.5">
        Brand Collabs
        {brandNew > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-xs font-bold text-brand tabular-nums">{brandNew}</span>
        )}
      </Link>)}
    </nav>
  );

  if (joined) {
    const mineIn = await getMyInterests(supabase, user.id);
    // "Jab tak wait, yeh bhi dekho": open collabs you haven't joined, ones that fit you or reply fast first.
    const { collabs: open } = await listCollabs(supabase, { city: null, niche: null, role: null }, 0, new Date(now).toISOString());
    const applied = new Set(mineIn.map((i) => i.post.id));
    const fresh = open.filter((c) => !applied.has(c.id) && c.author_id !== user.id);
    const [speeds, fits] = await Promise.all([getReplySpeeds(fresh.map((c) => c.id), now), getFits(supabase, user.id, fresh)]);
    const score = (c: (typeof fresh)[number]) => (fits.has(c.id) ? 0 : 2) + (speeds.get(c.id) === "fast" ? 0 : 1) + (speeds.get(c.id) === "quiet" ? 5 : 0);
    const more = [...fresh].sort((a, b) => score(a) - score(b)).slice(0, 3);
    return frame(
      <>
        {tabs}
        <MyInterests interests={mineIn} now={now} />
        {more.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">{mineIn.some((i) => i.status === "pending") ? "Jab tak wait, yeh bhi dekho" : "Ye collabs bhi dekho"}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {more.map((c) => (
                <CollabCard key={c.id} collab={c} now={now} fast={speeds.get(c.id) === "fast"} fits={fits.has(c.id)} />
              ))}
            </div>
          </section>
        )}
      </>,
    );
  }

  if (mine) {
    const posts = myPosts;
    return frame(
      <>
        {tabs}
        {posts.length === 0 ? (
          <div className="empty">
            <EmptyIcon icon={Clapperboard} />
            <p className="font-semibold text-ink">You haven&apos;t posted a collab yet</p>
            <p className="text-sm">Describe your idea and who you need. Creators who are interested will raise a hand.</p>
            <PostCollabButton city={myCity} missing={missing} signedIn={!!user} className="btn-primary btn-sm mt-1">
              Post a collab
            </PostCollabButton>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <CollabCard key={p.id} collab={p} now={now} mine={{ open: isOpen(p, now), waiting: p.waiting }} />
            ))}
          </div>
        )}
      </>,
    );
  }

  const city = one(params.city);
  const niche = one(params.niche);
  const role = one(params.role);
  const type = one(params.type);
  const filters: CollabFilters = {
    type: COLLAB_TYPES.some(([t]) => t === type) ? (type as CollabType) : null,
    city: CITIES.some(([c]) => c === city) ? city : null,
    niche: NICHES.some(([n]) => n === niche) ? (niche as Niche) : null,
    role: SKILLS.some(([s]) => s === role) ? (role as Skill) : null,
  };
  const page = Math.max(0, Number.parseInt(one(params.page) ?? "0", 10) || 0);
  const { collabs: listed, total } = await listCollabs(supabase, filters, page, new Date(now).toISOString());
  // Quiet collabs (a week of unanswered "I'm in") go to the end, so members apply where they'll hear back.
  // Collabs whose poster asked for someone like you come first, with a "Fits you" tag.
  const [speeds, fits] = await Promise.all([getReplySpeeds(listed.map((c) => c.id), now), getFits(supabase, user?.id, listed)]);
  const rank = (c: (typeof listed)[number]) => (fits.has(c.id) ? 0 : 1) + (speeds.get(c.id) === "quiet" ? 2 : 0);
  const collabs = [...listed].sort((a, b) => rank(a) - rank(b));
  const qs = (p: number) => {
    const q = new URLSearchParams();
    if (filters.type) q.set("type", filters.type);
    if (filters.city) q.set("city", filters.city);
    if (filters.niche) q.set("niche", filters.niche);
    if (filters.role) q.set("role", filters.role);
    if (p) q.set("page", String(p));
    return q.size ? `?${q}` : "";
  };

  return frame(
    <>
      {tabs}
      {user && one(params.from) === "profile" && (
        <p role="status" className="rounded-2xl bg-brand px-4 py-3 text-sm font-medium text-ink">
          Saved to your profile.{" "}
          {fits.size > 0 ? "Collabs that fit you are marked \u201cFits you\u201d and shown first." : "Here are the open collabs on Peerpop right now."}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <FilterPills filters={filters} />
        <p className="text-sm text-muted tabular-nums">
          {total} open {total === 1 ? "collab" : "collabs"}
        </p>
      </div>
      {collabs.length === 0 ? (
        <div className="empty">
          <EmptyIcon icon={Handshake} />
          <p className="font-semibold text-ink">No open collabs here yet</p>
          <p className="text-sm">Try removing a filter, or be the first to post one.</p>
          <PostCollabButton city={myCity} missing={missing} signedIn={!!user} className="btn-primary btn-sm mt-1">
            Post a collab
          </PostCollabButton>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collabs.map((c) => (
            <CollabCard key={c.id} collab={c} now={now} fast={speeds.get(c.id) === "fast"} fits={fits.has(c.id)} />
          ))}
        </div>
      )}
      <div className="flex justify-between text-sm">
        {page > 0 ? <Link href={`/collabs${qs(page - 1)}`} className="btn-secondary btn-sm"><ChevronLeft size={16} aria-hidden /> Newer</Link> : <span />}
        {(page + 1) * COLLAB_PAGE < total && (
          <Link href={`/collabs${qs(page + 1)}`} className="btn-secondary btn-sm">
            Older <ChevronRight size={16} aria-hidden />
          </Link>
        )}
      </div>
    </>,
  );
}
