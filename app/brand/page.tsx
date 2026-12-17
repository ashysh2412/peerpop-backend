import type { Metadata } from "next";
import { ChevronRight, MessageCircle, Plus, Search, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { BrandSummary } from "@/components/brand-profile";
import { Avatar } from "@/components/avatar";
import { HomeCollabs } from "@/components/home-collabs";
import { HomeTabs } from "@/components/home-tabs";
import { PostCard } from "@/components/post-card";
import { PeopleRail } from "@/components/rail";
import { RowsSkeleton } from "@/components/skeleton";
import { StickyRail } from "@/components/sticky-rail";
import { brandCollabFacts } from "@/lib/brand-collabs/catalog";
import { getBrandChats, getOwnBrandCollabs } from "@/lib/brand-collabs/data";
import { requireOrg } from "@/lib/brand-collabs/require";
import { listCollabs } from "@/lib/collabs/data";
import { closesLabel } from "@/lib/collabs/open-days";
import { FEED_PAGE, getFeed, getRecentJoins } from "@/lib/feed/data";
import { orgTypeLabel } from "@/lib/org/catalog";

export const metadata: Metadata = { title: "Home · Peerpop", robots: { index: false } };

function currentTime() {
  return Date.now();
}

/**
 * Home for brand and agency logins, laid out like the creator Home: their brand card on the left,
 * Feed / Collabs / Your brand collabs in the middle, and new creators plus chats on the right.
 * Brands can look at everything; posting, liking and commenting stay with creators for now.
 */
export default function BrandHomePage({ searchParams }: PageProps<"/brand">) {
  return (
    <main className="page">
      <Suspense fallback={<RowsSkeleton count={3} />}>
        <BrandHome searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function BrandHome({ searchParams }: Pick<PageProps<"/brand">, "searchParams">) {
  const { supabase, user, org } = await requireOrg("/brand");
  const { before, tab } = await searchParams;
  const cursor = typeof before === "string" && !Number.isNaN(Date.parse(before)) ? before : null;
  const now = currentTime();
  const [collabs, chats, posts, { collabs: open, total: openTotal }, people] = await Promise.all([
    getOwnBrandCollabs(supabase, user.id),
    getBrandChats(supabase),
    getFeed(supabase, cursor),
    listCollabs(supabase, { city: null, niche: null, role: null }, 0, new Date(now).toISOString(), 200),
    cursor ? Promise.resolve([]) : getRecentJoins(supabase, user.id, 5),
  ]);
  const kind = orgTypeLabel(org.org_type);
  const interested = collabs.filter((c) => c.status === "open").reduce((n, c) => n + c.interested, 0);
  // With no brand collab yet, the first thing they see is how to post one.
  const initial = tab === "collabs" ? "collabs" : tab === "brands" || (collabs.length === 0 && !cursor && tab !== "feed") ? "brands" : "feed";

  const feed = (
    <>
      {posts.length === 0 && <div className="empty">{cursor ? "You're all caught up." : "No posts yet."}</div>}
      {posts.map((post) => (
        <PostCard key={post.id} post={post} me={null} now={now} />
      ))}
      {posts.length === FEED_PAGE && (
        <Link href={`/brand?tab=feed&before=${encodeURIComponent(posts[posts.length - 1].created_at)}`} className="btn-secondary self-center">
          Show older posts
        </Link>
      )}
    </>
  );

  const own = (
    <>
      {collabs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Creators who tap &quot;I&apos;m in&quot; show up here. Open one to see them and chat.</p>
          <Link href="/brand/new" className="btn-secondary btn-sm">
            <Plus size={15} /> New brand collab
          </Link>
        </div>
      )}
      {collabs.length === 0 ? (
        <section className="card flex flex-col gap-5 p-6 sm:p-8">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Find creators for your {kind.toLowerCase()} in 3 steps</h2>
            <p className="mt-1 text-sm text-muted">Stop chasing creators. Start discovering them.</p>
          </div>
          <ol className="flex flex-col gap-4">
            {[
              ["Post what you need", "Requirement, city, niche and follower range. Takes a minute."],
              ["Creators tap \"I'm in\"", "Creators who fit see it on Peerpop and show interest."],
              ["Open profiles and chat", "See their work and numbers in one tap, then chat right here on Peerpop."],
            ].map(([title, text], i) => (
              <li key={title} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-ink">{i + 1}</span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ol>
          <Link href="/brand/new" className="btn-dark btn-lg self-start">
            <Plus size={18} /> Post a brand collab
          </Link>
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          {collabs.map((c) => {
            const closes = c.status === "open" ? closesLabel(c.closes_at, now) : null;
            return (
              <Link key={c.id} href={`/brand/collabs/${c.id}`} className="card-link flex items-center gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">{c.requirement}</p>
                  <p className="mt-1 truncate text-sm text-muted">{brandCollabFacts(c).map(([, v]) => v).join(" · ")}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${c.interested > 0 ? "bg-ink text-brand" : "bg-sunken text-muted"}`}>
                      <Users size={12} /> {c.interested} interested
                    </span>
                    <span className="text-muted">{closes ?? "Closed"}</span>
                  </p>
                </div>
                <ChevronRight size={18} className="shrink-0 text-muted" />
              </Link>
            );
          })}
        </section>
      )}

    </>
  );

  const chatList = (
    <>
      {chats.length > 0 && (
        <section id="chats" className="card scroll-mt-20 p-2">
          <h2 className="flex items-center gap-2 px-3 pt-3 pb-2 font-semibold">
            <MessageCircle size={18} /> Chats with creators
          </h2>
          <ul>
            {chats.map((c) => (
              <li key={c.creator_id}>
                <Link href={`/brand/chat/${c.creator_handle}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-sunken">
                  <Avatar path={c.creator_photo} name={c.creator_name} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate ${c.unread ? "font-semibold" : "font-medium"}`}>{c.creator_name}</span>
                    <span className="block truncate text-sm text-muted">
                      {c.last_from_me ? "You: " : ""}
                      {c.last_body}
                    </span>
                  </span>
                  {c.unread > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-bold text-ink">{c.unread}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

    </>
  );

  return (
    <div className="mx-auto grid w-full max-w-[1240px] items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)_280px] lg:gap-5 xl:grid-cols-[260px_minmax(0,1fr)_320px] xl:gap-6">
      <BrandSummary brand={org} collabs={collabs.filter((c) => c.status === "open").length} chats={chats.length} />
      <div className="flex min-w-0 flex-col gap-5">
        {!cursor && (
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted">{kind}</p>
              <h1 className="page-title truncate">Hi, {org.org_name}</h1>
            </div>
          </div>
        )}
        {cursor ? (
          feed
        ) : (
          <HomeTabs
            base="/brand"
            initial={initial}
            collabCount={openTotal}
            brandCount={interested}
            brandsLabel="My brand collabs"
            feed={feed}
            collabs={<HomeCollabs collabs={open} me={user.id} city={org.city_slug} canPost={false} />}
            brands={own}
          />
        )}
        {chatList}
      </div>
      <StickyRail>
        <aside className="flex min-w-0 flex-col gap-4">
          <section className="card flex flex-col gap-3 bg-ink! p-5 text-white">
            <p className="text-base font-semibold">Need creators for a campaign?</p>
            <p className="text-sm text-white/75">Post what you need. Creators who fit tap &quot;I&apos;m in&quot; and you chat here on Peerpop.</p>
            <Link href="/brand/new" className="btn-primary btn-sm self-start">
              <Plus size={15} /> Post a brand collab
            </Link>
          </section>
          <PeopleRail people={people} title="New on Peerpop" viewOnly href="/creators?sort=newest" />
          <Link href="/creators?sort=newest" className="card-link flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-ink" aria-hidden>
              <Search size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Find creators</span>
              <span className="block text-xs text-muted">By niche, city and followers</span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-muted" />
          </Link>
          <p className="text-center text-xs text-muted">
            Questions?{" "}
            <a href="mailto:hello@peerpop.in" className="font-semibold text-ink hover:underline">
              hello@peerpop.in
            </a>
          </p>
        </aside>
      </StickyRail>
    </div>
  );
}
