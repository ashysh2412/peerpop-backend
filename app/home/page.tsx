import type { Metadata } from "next";
import { PartyPopper, Sparkles } from "lucide-react";
import { EmptyIcon } from "@/components/empty-icon";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import {
  CreatorsLikeYou,
  JodiRail,
  LockedJodi,
} from "@/components/creators-like-you";
import { HomeHeader } from "@/components/home-header";
import { GetStarted, HomeRail } from "@/components/home-rail";
import { HomeTabs } from "@/components/home-tabs";
import { NewsBox } from "@/components/creator-news";
import { getCreatorNews } from "@/lib/news/data";
import { HOME_NEWS_DAYS, SEEN_COOKIE, countNew } from "@/lib/news/rules";
import { cookies } from "next/headers";
import { isV2 } from "@/lib/mock";
import { CreatorIndustry, CreatorIndustryPhone, JustJoinedCards, OpportunitiesTabs, PeopleYouShouldKnow, ProfileStats, ProfileTip, type Person } from "@/components/mock-v2";
import { BrandCollabsList } from "@/components/brand-collabs-list";
import { getOpenBrandCollabs } from "@/lib/brand-collabs/data";
import { HomeCollabs } from "@/components/home-collabs";
import { collabGaps, hasProvenPage } from "@/lib/collabs/ready";
import { PixelSignedUp } from "@/components/meta-pixel";
import { PostCard } from "@/components/post-card";
import { PostComposer } from "@/components/post-composer";
import { ProfileSummary } from "@/components/profile-summary";
import { WaitingRequests } from "@/components/waiting-requests";
import { type Collab, getWaitingInterests, listCollabs } from "@/lib/collabs/data";
import { getFits } from "@/lib/collabs/fit-data";
import { getWaitingRequests } from "@/lib/connections/data";
import { jodiNote } from "@/lib/feed/jodi-note";
import {
  FEED_PAGE,
  getFeed,
  getMatches,
  getPost,
  getRecentJoins,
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

/** Your own open collabs first (so you can see they're live), then the ones whose poster asked for someone like you, then your city or a skill you have. */
function rankCollabs(
  collabs: Collab[],
  me: { user_id: string; city_slug: string | null; skills: string[] },
  fits: Set<string>,
) {
  const fit = (c: Collab) =>
    (c.author_id === me.user_id ? 10 : 0) +
    (fits.has(c.id) ? 5 : 0) +
    (c.city_slug && c.city_slug === me.city_slug ? 1 : 0) +
    (c.roles_needed.some((r) => me.skills.includes(r)) ? 1 : 0);
  return [...collabs].sort((a, b) => fit(b) - fit(a));
}

async function Home({
  searchParams,
}: Pick<PageProps<"/home">, "searchParams">) {
  const { supabase, user } = await requireUser("/home");
  const { profile, created } = await ensureProfile(supabase, user);
  const { before, tab, welcome, note, popup, from } = await searchParams;
  const showCollabs = tab === "collabs";
  const cursor =
    typeof before === "string" && !Number.isNaN(Date.parse(before))
      ? before
      : null;

  const now = currentTime();
  // Safety net: anyone who still has no Peerpop chat gets the welcome now (it checks first, so never twice).
  if (!created) after(() => welcomeNewMember(user.id, now).catch((err) => console.error("welcome safety net", err)));
  const [
    posts,
    people,
    { collabs, total: openTotal },
    steps,
    platforms,
    waiting,
    official,
    waitingInterests,
    views,
    brandCollabs,
    creatorNews,
    jar,
  ] = await Promise.all([
    getFeed(supabase, cursor),
    cursor ? Promise.resolve([]) : getRecentJoins(supabase, user.id),
    listCollabs(
      supabase,
      { city: null, niche: null, role: null },
      0,
      new Date(now).toISOString(),
      // Home's Collabs tab lists every open collab (not just the first 20), so its count matches the Collabs page.
      200,
    ),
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
    cursor ? Promise.resolve([]) : getOpenBrandCollabs(supabase),
    cursor ? Promise.resolve({ news: [], events: [], deals: [] }) : getCreatorNews(supabase, now, profile.city_slug, HOME_NEWS_DAYS),
    cookies(),
  ]);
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
  const myFollowers =
    Math.max(
      0,
      ...platforms.map(
        (a) =>
          (a.source === "verified" ? a.stats?.followers : a.self_followers) ??
          0,
      ),
    ) || null;
  // The Peerpop account posts collabs for everyone, so it never has to fill these in.
  const collabMissing = official.data
    ? []
    : collabGaps({ city_slug: profile.city_slug, niches: profile.niches, page: hasProvenPage(platforms) });
  const matches = cursor
    ? []
    : await getMatches(supabase, profile, myFollowers);
  const seeAll = profile.city_slug
    ? `/creators?city=${profile.city_slug}`
    : profile.niches.length
      ? `/creators?niche=${profile.niches.join(",")}`
      : "/creators";
  const missing = [
    !profile.city_slug && "city",
    !profile.niches.length && "niche",
    !myFollowers && "follower count",
  ].filter((m): m is string => !!m);
  const notes = Object.fromEntries(
    matches.map((m) => [m.user_id, jodiNote(profile.display_name, m)]),
  );
  const hellos = matches.slice(0, 3).map((m) => ({
    user_id: m.user_id,
    name: m.display_name,
    note: notes[m.user_id],
  }));
  // Phones: in the feed. Laptops and wider: at the top of the right-hand column instead.
  // Auto Jodi can't match without a niche and a follower count, so the Jodis stay locked until they're added.
  const locked = !profile.niches.length || !myFollowers;
  const likeYou = (
    // empty:hidden: when there's nobody to suggest, the wrapper must not add a second gap to the feed.
    <div className="empty:hidden lg:hidden">
      {locked ? (
        <LockedJodi people={matches} />
      ) : (
        <CreatorsLikeYou
          people={matches}
          seeAll={seeAll}
          missing={missing}
          hellos={hellos}
          notes={notes}
        />
      )}
    </div>
  );
  // On phones, new creators (fewer than 3 connections) see their Jodi right at the top; everyone else after the 2nd post.
  const jodiFirst = steps.connections < 3;
  const firstName = profile.display_name.split(" ")[0];
  // Peerpop Spotlight posts stay on top of the feed for their first 7 days.
  const pinned = cursor
    ? []
    : (await Promise.all((await getPinnedPostIds(supabase, new Date(now).toISOString())).map((id) => getPost(supabase, user.id, id)))).filter(
        (p): p is NonNullable<typeof p> => !!p,
      );
  const pinnedIds = new Set(pinned.map((p) => p.id));
  const fits = await getFits(supabase, user.id, collabs);
  const open = rankCollabs(collabs, profile, fits);
  const fitIds = [...fits];
  const feed = (
    <>
      {!cursor && (
        <PostComposer
          userId={user.id}
          firstName={firstName}
          name={profile.display_name}
          photo={profile.photo_path}
          canUploadVideo={!!official.data}
        />
      )}
      {!cursor && (
        // Phones: Creator News under the composer. Laptops: at the top of the right-hand column.
        <div className="empty:hidden lg:hidden">
          <NewsBox {...newsProps} phone />
        </div>
      )}
      {pinned.map((post) => (
        <PostCard key={post.id} post={post} me={user.id} now={now} />
      ))}
      {!cursor && (
        <div className="empty:hidden lg:hidden">
          <GetStarted steps={steps} compact />
        </div>
      )}
      {!cursor && (jodiFirst || posts.length < 2) && likeYou}
      {posts.length === 0 && (
        <div className="empty">
          {cursor ? (
            "You're all caught up."
          ) : (
            <>
              <EmptyIcon icon={Sparkles} />
              <p className="font-semibold text-ink">Your feed is quiet</p>
              <p className="max-w-sm text-sm">
                Share your first update, or tap a creator above to connect.
                Their posts will show up here.
              </p>
            </>
          )}
        </div>
      )}
      {posts.filter((post) => !pinnedIds.has(post.id)).map((post, i) => (
        <Fragment key={post.id}>
          <PostCard post={post} me={user.id} now={now} />
          {!cursor && !jodiFirst && i === 1 && likeYou}
        </Fragment>
      ))}
      {posts.length === FEED_PAGE && (
        <Link
          href={`/home?before=${encodeURIComponent(posts[posts.length - 1].created_at)}`}
          className="btn-secondary self-center"
        >
          Show older posts
        </Link>
      )}
    </>
  );

  if (!cursor && (await isV2())) {
    // MOCKUP ONLY: the refined Home from the 23 Dec brief.
    const everyone = ((await supabase.from("creator_search_rows").select("*").limit(50)).data ?? []) as Person[];
    const portfolio = (await supabase.from("profile_videos").select("id", { count: "exact", head: true }).eq("user_id", user.id)).count ?? 0;
    const tip = !profile.photo_path ? "Add a profile photo so people recognise you" : !profile.city_slug ? "Add your city to meet creators near you" : null;
    const industry = {
      ...creatorNews,
      now,
      peerpopDeals: brandCollabs.slice(0, 1).map((b) => ({ id: b.id, title: b.requirement, brand: b.org_name, pay: "Paid", deadline: `closes ${new Date(b.closes_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` })),
    };
    const meV2 = { city_slug: profile.city_slug, niches: profile.niches, skills: profile.skills, languages: profile.languages ?? [] };
    return (
      <div className="mx-auto grid w-full max-w-[1240px] items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)_300px] xl:grid-cols-[250px_minmax(0,1fr)_340px] xl:gap-6">
        <ProfileSummary
          profile={profile}
          connections={steps.connections}
          posts={steps.posts}
          platforms={platforms}
          stats={<ProfileStats connections={steps.connections} views={views.total} portfolio={portfolio} posts={steps.posts} handle={profile.handle} />}
          tip={<ProfileTip text={tip} />}
        />
        <div className="flex min-w-0 flex-col gap-5">
          <HomeHeader firstName={firstName} people={[]} newViews={views.fresh}>
            <JustJoinedCards people={[...everyone].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))} />
          </HomeHeader>
          <WaitingRequests requests={waiting} interests={waitingInterests} />
          <PeopleYouShouldKnow
            people={everyone}
            me={meV2}
            skip={waiting.requests.map((r) => r.from_user)}
            nudge={!profile.city_slug ? "Add your city to meet creators near you" : null}
          />
          <div className="lg:hidden">
            <CreatorIndustryPhone {...industry} />
          </div>
          <PostComposer userId={user.id} firstName={firstName} name={profile.display_name} photo={profile.photo_path} canUploadVideo={false} types placeholder={`Share your work or ask the community, ${firstName}`} />
          {posts.map((post) => (
            <PostCard key={post.id} post={post} me={user.id} now={now} />
          ))}
        </div>
        <StickyRail>
          <aside className="hidden flex-col gap-4 lg:flex">
            <CreatorIndustry {...industry} />
          </aside>
        </StickyRail>
      </div>
    );
  }
  return (
    <div className="mx-auto grid w-full max-w-[1240px] items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)_280px] lg:gap-5 xl:grid-cols-[260px_minmax(0,1fr)_320px] xl:gap-6">
      <ProfileSummary
        profile={profile}
        connections={steps.connections}
        posts={steps.posts}
        platforms={platforms}
        views={PROFILE_VIEWS_VISIBLE ? views : undefined}
      />
      <div className="flex min-w-0 flex-col gap-5">
        {(basicsPreview || basicsMissing.length > 0) && (
          <BasicsPopup missing={basicsPreview ? ["link", "category", "city"] : basicsMissing} done={basicsDone} preview={basicsPreview} fromEmail={fromEmail} />
        )}
        {!cursor && (
          <>
            <HomeHeader firstName={firstName} people={people} newViews={views.fresh} />
            <WaitingRequests requests={waiting} interests={waitingInterests} />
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
          </>
        )}

        {cursor ? (
          feed
        ) : (
          <HomeTabs
            // Plain Home opens on the Feed again (owner, 19 Dec: refresh kept jumping to Collabs). The tab in the address keeps refresh on the same tab.
            initial={showCollabs ? "collabs" : tab === "brands" ? "brands" : "feed"}
            collabCount={openTotal}
            brandCount={brandCollabs.filter((c) => !c.i_am_in).length}
            feed={feed}
            collabs={
              // Phones keep Your collab Jodi now that Home opens here (on laptops it's in the right column).
              <>
                {jodiFirst && likeYou}
                <HomeCollabs collabs={open} me={user.id} city={profile.city_slug} missing={collabMissing} fits={fitIds} />
                {!jodiFirst && likeYou}
              </>
            }
            brands={<BrandCollabsList collabs={brandCollabs} now={now} missing={collabMissing} />}
          />
        )}
      </div>
      <StickyRail>
        <HomeRail
          steps={steps}
          collabs={[...collabs].sort((a, b) => Number(fits.has(b.id)) - Number(fits.has(a.id))).slice(0, 4)}
          fits={fitIds}
          news={<NewsBox {...newsProps} />}
          jodi={
            locked ? (
              <LockedJodi people={matches} />
            ) : (
              <JodiRail
                people={matches.slice(0, 3)}
                seeAll={seeAll}
                missing={missing}
                hellos={hellos}
                notes={notes}
              />
            )
          }
        />
      </StickyRail>
    </div>
  );
}
