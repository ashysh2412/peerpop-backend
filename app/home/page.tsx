import type { Metadata } from "next";
import { PartyPopper, Sparkles } from "lucide-react";
import { EmptyIcon } from "@/components/empty-icon";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { HomeRail } from "@/components/home-rail";
import { PeopleRail, PeopleYouShouldKnow, ProfileStats, ProfileTip, ViewsStrip, profileTip } from "@/components/people-you-should-know";
import { getPeopleToKnow } from "@/lib/people/data";
import { parseSeen, seenCookie } from "@/lib/people/seen";
import { SeenPeople } from "@/components/seen-people";
import { IndustryShortcuts, NewsBox } from "@/components/creator-news";
import { getOpenBrandCollabs } from "@/lib/brand-collabs/data";
import { withPeerpopDeals } from "@/lib/news/peerpop-deals";
import { getCreatorNews } from "@/lib/news/data";
import { HOME_NEWS_DAYS, SEEN_COOKIE, countNew } from "@/lib/news/rules";
import { cookies } from "next/headers";
import { PixelSignedUp } from "@/components/meta-pixel";
import { PostCard } from "@/components/post-card";
import { PostComposer } from "@/components/post-composer";
import { ProfileSummary } from "@/components/profile-summary";
import { WaitingStrip } from "@/components/waiting-requests";
import { getWaitingInterests, listCollabs } from "@/lib/collabs/data";
import { getFits } from "@/lib/collabs/fit-data";
import { getWaitingRequests } from "@/lib/connections/data";
import {
  FEED_PAGE,
  getFeed,
  getPost,
  getStarterSteps,
} from "@/lib/feed/data";
import { getOwnPlatforms, requireUser } from "@/lib/profile/data";
import { ensureProfile } from "@/lib/profile/ensure";
import { NO_VIEWS, PROFILE_VIEWS_VISIBLE, getVisitSummary, ringVisitBell } from "@/lib/profile/visits";
import { welcomeNewMember } from "@/lib/jodi/auto";
import { after } from "next/server";
import { HomeSkeleton } from "@/components/skeleton";
import { StickyRail } from "@/components/sticky-rail";
import { getPinnedPostIds } from "@/lib/spotlight/data";
import { redirect } from "next/navigation";
import { BasicsPopup } from "@/components/basics-popup";
import { type Basic, missingBasics } from "@/lib/profile/basics";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { CITIES, NICHES, labelFor } from "@/lib/catalog";

export const metadata: Metadata = { title: "Home · Peerpop" };

function currentTime() {
  return Date.now();
}

export default function HomePage({ searchParams }: PageProps<"/home">) {
  return (
    <main className="page">
      <Suspense fallback={<HomeSkeleton />}>
        <Home searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Home({
  searchParams,
}: Pick<PageProps<"/home">, "searchParams">) {
  const { before, tab, welcome, note, popup, from } = await searchParams;
  // Collabs and brand collabs moved to Opportunities (23 Dec): old Home tab links land there.
  if (tab === "collabs") redirect("/collabs");
  if (tab === "brands") redirect("/brands");
  const { supabase, user } = await requireUser("/home");
  const { profile, created } = await ensureProfile(supabase, user);
  const cursor =
    typeof before === "string" && !Number.isNaN(Date.parse(before))
      ? before
      : null;

  const now = currentTime();
  // Safety net: anyone who still has no Peerpop chat gets the welcome now (it checks first, so never twice).
  if (!created) after(() => welcomeNewMember(user.id, now).catch((err) => console.error("welcome safety net", err)));
  const [
    posts,
    { collabs },
    steps,
    platforms,
    waiting,
    official,
    waitingInterests,
    views,
    externalNews,
    jar,
    portfolio,
    brandDeals,
  ] = await Promise.all([
    getFeed(supabase, cursor),
    // The newest open collabs for the small box on the right (laptops).
    listCollabs(supabase, { city: null, niche: null, role: null }, 0, new Date(now).toISOString(), 20),
    getStarterSteps(supabase, profile),
    getOwnPlatforms(supabase, user.id),
    cursor
      ? Promise.resolve({ total: 0, requests: [] })
      : getWaitingRequests(supabase, user.id),
    cursor
      ? Promise.resolve({ data: null })
      : supabase
          .from("official_accounts")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle(),
    cursor
      ? Promise.resolve({ total: 0, interests: [] })
      : getWaitingInterests(supabase, user.id),
    PROFILE_VIEWS_VISIBLE ? getVisitSummary(supabase) : Promise.resolve(NO_VIEWS),
    cursor ? Promise.resolve({ news: [], events: [], deals: [] }) : getCreatorNews(supabase, now, profile.city_slug, HOME_NEWS_DAYS),
    cookies(),
    // Portfolio items: the videos of your work on your profile.
    supabase.from("profile_videos").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    // Brand deals posted on Peerpop go first in Creator Industry → Brand Deals, marked "On Peerpop".
    cursor ? Promise.resolve([]) : getOpenBrandCollabs(supabase),
  ]);
  const creatorNews = { ...externalNews, deals: withPeerpopDeals(externalNews.deals, brandDeals) };
  // Creator News: how many stories and deals came out since this member last opened /news.
  const newsProps = {
    ...creatorNews,
    fresh: countNew([...creatorNews.news, ...creatorNews.deals], jar.get(SEEN_COOKIE)?.value, now),
    now,
  };
  // "Who viewed your profile": at most one bell a day, only when someone new viewed you (no emails).
  if (!cursor && views.fresh > 0) await ringVisitBell(supabase).catch((err) => console.error("profile view bell", err));
  // "Let's find your next collaboration!": only for creators missing their Instagram/YouTube, category or city.
  // Admins can look at it with ?popup=preview (all three fields, saves nothing).
  const basicsMissing = cursor || official.data ? [] : missingBasics(profile, platforms);
  const basicsPreview = !cursor && popup === "preview" && (await isConfirmedAdmin(supabase));
  // From the "Unlock My Collaborations" email: the pop-up opens even if skipped earlier, and both
  // saving and skipping lead to open collabs. Already complete? Straight to collabs.
  const fromEmail = from === "winback" && !cursor && !basicsPreview;
  if (fromEmail && basicsMissing.length === 0) redirect("/collabs?from=email");
  const social = platforms.find((a) => (a.platform === "instagram" || a.platform === "youtube") && (a.handle || a.url));
  const basicsDone: { field: Basic; value: string }[] = basicsPreview
    ? []
    : [
        ...(social ? [{ field: "link" as const, value: social.handle || social.url || "" }] : []),
        ...(profile.niches.length ? [{ field: "category" as const, value: profile.niches.map((n) => labelFor(NICHES, n)).join(", ") }] : []),
        ...(profile.city_slug ? [{ field: "city" as const, value: labelFor(CITIES, profile.city_slug) }] : []),
      ];
  // "People You Should Know" (replaced "Your collab Jodi", 23 Dec): networking reasons, not follower counts.
  const people = cursor
    ? []
    : await getPeopleToKnow(
        supabase,
        user.id,
        { city_slug: profile.city_slug, niches: profile.niches, skills: profile.skills, languages: profile.languages ?? [] },
        steps.connections,
        now,
        // Faces already suggested this session (here or on Network) go to the back.
        { seen: parseSeen(jar.get(seenCookie("network"))?.value) },
      );
  // One profile tip, only while something that helps people find you is missing. The Peerpop account never sees it.
  const tip = official.data ? null : profileTip(profile);
  const firstName = profile.display_name.split(" ")[0];
  // Peerpop Spotlight posts stay on top of the feed for their first 7 days.
  const pinned = cursor
    ? []
    : (await Promise.all((await getPinnedPostIds(supabase, new Date(now).toISOString())).map((id) => getPost(supabase, user.id, id)))).filter(
        (p): p is NonNullable<typeof p> => !!p,
      );
  const pinnedIds = new Set(pinned.map((p) => p.id));
  const feedPosts = posts.filter((post) => !pinnedIds.has(post.id));
  const fits = await getFits(supabase, user.id, collabs);
  const fitIds = [...fits];

  return (
    <div className="mx-auto grid w-full max-w-[1240px] items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)_280px] lg:gap-5 xl:grid-cols-[260px_minmax(0,1fr)_320px] xl:gap-6">
      <ProfileSummary
        profile={profile}
        connections={steps.connections}
        posts={steps.posts}
        platforms={platforms}
        stats={
          <ProfileStats
            connections={steps.connections}
            views={PROFILE_VIEWS_VISIBLE ? views : null}
            portfolio={portfolio.count ?? 0}
            posts={steps.posts}
            handle={profile.handle}
          />
        }
        tip={<ProfileTip text={tip} />}
      >
        {/* Laptops: People You Should Know under the profile card (owner, 23 Dec). */}
        {!cursor && <PeopleRail people={people} />}
        {!cursor && <SeenPeople where="home" ids={people.map((p) => p.user_id)} />}
      </ProfileSummary>
      {/* Centre: the post box and the community feed first (owner, 23 Dec). */}
      <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
        {(basicsPreview || basicsMissing.length > 0) && (
          <BasicsPopup missing={basicsPreview ? ["link", "category", "city"] : basicsMissing} done={basicsDone} preview={basicsPreview} fromEmail={fromEmail} />
        )}
        {!cursor && (
          <>
            {/* Phones: News, Brand Deals and Events one tap away, right under the header. */}
            <div className="lg:hidden">
              <IndustryShortcuts {...creatorNews} seen={jar.get(SEEN_COOKIE)?.value} now={now} />
            </div>
            <WaitingStrip requests={waiting} interests={waitingInterests} />
            <ViewsStrip fresh={views.fresh} />
            {(note === "blocked" || note === "reported-blocked") && (
              <p className="rounded-2xl bg-sunken px-4 py-3 text-sm">
                {note === "blocked"
                  ? "Blocked."
                  : "Thanks for telling us. They're blocked."}{" "}
                You won&apos;t see each other on Peerpop. You can unblock them
                in{" "}
                <Link
                  href="/settings/profile#blocked"
                  className="font-semibold underline"
                >
                  Settings
                </Link>
                .
              </p>
            )}
            {(welcome || created) && <PixelSignedUp userId={user.id} />}
            {(welcome || created) && (
              <p className="rounded-2xl bg-brand-soft px-4 py-3 text-sm text-brand-ink">
                <PartyPopper
                  size={16}
                  className="inline align-[-3px] text-brand-ink"
                />{" "}
                <span className="font-semibold">You&apos;re in!</span> Say hello
                with a post, or{" "}
                <Link
                  href="/settings/profile"
                  className="font-semibold underline"
                >
                  add your photo and what you make
                </Link>
                .
              </p>
            )}
            <PostComposer
              userId={user.id}
              firstName={firstName}
              name={profile.display_name}
              photo={profile.photo_path}
              canUploadVideo={!!official.data}
            />
          </>
        )}
        {pinned.map((post) => (
          <PostCard key={post.id} post={post} me={user.id} now={now} />
        ))}
        {posts.length === 0 && (
          <div className="empty">
            {cursor ? (
              "You're all caught up."
            ) : (
              <>
                <EmptyIcon icon={Sparkles} />
                <p className="font-semibold text-ink">Your feed is quiet</p>
                <p className="max-w-sm text-sm">
                  Share your first update, or connect with a creator below.
                  Their posts will show up here.
                </p>
              </>
            )}
          </div>
        )}
        {feedPosts.map((post, i) => (
          <Fragment key={post.id}>
            <PostCard post={post} me={user.id} now={now} />
            {/* Phones: people to know between posts, not stacked above the feed (laptops have them on the left). */}
            {!cursor && i === 1 && <div className="lg:hidden"><PeopleYouShouldKnow people={people.slice(0, 3)} /></div>}
            {!cursor && i === 5 && <div className="lg:hidden"><PeopleYouShouldKnow people={people.slice(3, 6)} title="More people to know" /></div>}
          </Fragment>
        ))}
        {/* Short feeds still show the people (once). */}
        {!cursor && feedPosts.length < 2 && <div className="lg:hidden"><PeopleYouShouldKnow people={people.slice(0, 3)} /></div>}
        {/* Phones: the profile tip sits low (laptops have it in the profile card). */}
        {!cursor && tip && (
          <div className="lg:hidden">
            <ProfileTip text={tip} card />
          </div>
        )}
        {posts.length === FEED_PAGE && (
          <Link
            href={`/home?before=${encodeURIComponent(posts[posts.length - 1].created_at)}`}
            className="btn-secondary self-center"
          >
            Show older posts
          </Link>
        )}
      </div>
      <StickyRail>
        <HomeRail
          collabs={[...collabs].sort((a, b) => Number(fits.has(b.id)) - Number(fits.has(a.id))).slice(0, 3)}
          fits={fitIds}
          news={<NewsBox {...newsProps} />}
        />
      </StickyRail>
    </div>
  );
}
