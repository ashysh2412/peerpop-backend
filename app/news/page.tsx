import type { Metadata } from "next";
import { Suspense } from "react";
import { NewsList } from "@/components/creator-news";
import { NewsSeen } from "@/components/news-seen";
import { RowsSkeleton } from "@/components/skeleton";
import { getCreatorNews } from "@/lib/news/data";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Creator News · Peerpop",
  description: "Instagram and YouTube updates, creator stories, events and brand deals for creators, every day.",
};

function currentTime() {
  return Date.now();
}

/** Creator News: open to everyone, members and visitors alike (so Google can find it too). */
export default function NewsPage() {
  return (
    <main className="page">
      <div className="mx-auto w-full max-w-[680px]">
        <Suspense fallback={<RowsSkeleton />}>
          <News />
        </Suspense>
      </div>
    </main>
  );
}

async function News() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);
  // Members see events in their own city first.
  const city = user
    ? ((await supabase.from("creator_profiles").select("city_slug").eq("user_id", user.id).maybeSingle()).data?.city_slug ?? null)
    : null;
  const now = currentTime();
  const bundle = await getCreatorNews(supabase, now, city);
  return (
    <>
      <NewsSeen />
      <NewsList {...bundle} now={now} />
    </>
  );
}
