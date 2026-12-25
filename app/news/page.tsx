import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsList, type NewsPart } from "@/components/creator-news";
import { NewsSeen } from "@/components/news-seen";
import { RowsSkeleton } from "@/components/skeleton";
import { getCreatorNews } from "@/lib/news/data";
import { getOpenBrandCollabs } from "@/lib/brand-collabs/data";
import { withPeerpopDeals } from "@/lib/news/peerpop-deals";
import { ALL_NEWS_DAYS } from "@/lib/news/rules";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Creator Industry · Peerpop",
  description: "Instagram and YouTube updates, creator stories, events and brand deals for creators, every day.",
};

function currentTime() {
  return Date.now();
}

/** Creator News: open to everyone, members and visitors alike (so Google can find it too). */
export default function NewsPage({ searchParams }: PageProps<"/news">) {
  return (
    <main className="page">
      <div className="mx-auto w-full max-w-[680px]">
        <Suspense fallback={<RowsSkeleton />}>
          <News searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function News({ searchParams }: Pick<PageProps<"/news">, "searchParams">) {
  const { show } = await searchParams;
  const only: NewsPart | null = show === "news" || show === "deals" || show === "events" ? show : null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);
  // Members see events in their own city first.
  const city = user
    ? ((await supabase.from("creator_profiles").select("city_slug").eq("user_id", user.id).maybeSingle()).data?.city_slug ?? null)
    : null;
  const now = currentTime();
  // Brand deals posted on Peerpop come first, marked "On Peerpop" (members only; visitors can't read them).
  const [external, brandDeals] = await Promise.all([getCreatorNews(supabase, now, city, ALL_NEWS_DAYS, 50), user ? getOpenBrandCollabs(supabase) : Promise.resolve([])]);
  const bundle = { ...external, deals: withPeerpopDeals(external.deals, brandDeals) };
  return (
    <>
      <NewsSeen />
      <NewsList {...bundle} now={now} only={only} />
    </>
  );
}
