import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, Search as SearchIcon } from "lucide-react";
import { EmptyIcon } from "@/components/empty-icon";
import Link from "next/link";
import { Suspense } from "react";
import { CreatorFilters } from "@/components/creator-filters";
import { CreatorNameSearch } from "@/components/creator-name-search";
import { CreatorCard, type CreatorRow as Row } from "@/components/creator-card";
import { getStates, type ConnectionState } from "@/lib/connections/data";
import { PAGE_SIZE, parseFilters, toQueryString, type SearchFilters } from "@/lib/search/params";
import { searchByName, searchForGuests, websitePicks } from "@/lib/search/by-name";
import { createClient } from "@/lib/supabase/server";
import { getOwnOrganisation } from "@/lib/org/data";
import { getSessionUser } from "@/lib/supabase/session";
import { JustJoinedCards } from "@/components/people-you-should-know";
import { getRecentFilledJoins } from "@/lib/people/data";
import { CreatorsSkeleton } from "@/components/skeleton";

/** Signed-out visitors see the best first look: up to 48 creators with a photo, biggest audience first. */
const GUEST_LIMIT = 48;
const ACTIVE_TAB = "tab bg-brand font-semibold text-ink hover:text-ink";

export const metadata: Metadata = { title: "Discover creators · Peerpop" };

export default function CreatorsPage({ searchParams }: PageProps<"/creators">) {
  return (
    <main className="page flex flex-col gap-6">
      <div>
        <h1 className="page-title">Discover creators</h1>
        <p className="mt-1 text-muted">Search by name, or pick a city and niche.</p>
      </div>
      <Suspense fallback={<CreatorsSkeleton />}>
        <Search searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Search({ searchParams }: Pick<PageProps<"/creators">, "searchParams">) {
  const filters = parseFilters(await searchParams);
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);
  if (!user) filters.page = 1;
  // Visitors on the plain page see the creators the admin hand-picked; with a search or filter, the best matches.
  const picks = !user && isPlain(filters) ? await websitePicks(supabase) : [];
  // Brand and agency logins don't connect: their cards open the profile instead.
  const isBrand = user ? !!(await getOwnOrganisation(supabase, user.id)) : false;
  const { data, error } = picks.length
    ? { data: picks, error: null }
    : !user
    ? await searchForGuests(supabase, filters, GUEST_LIMIT + 4)
    : await searchByName(supabase, filters, { relevantFor: isBrand ? undefined : await myBasics(supabase, user.id) });
  const rows = (data ?? []) as Row[];
  const official = user ? [] : ((await supabase.from("official_accounts").select("user_id")).data ?? []).map((o) => o.user_id as string);
  const others = rows.map((r) => r.user_id).filter((id) => id !== user?.id);
  const states = user && !isBrand ? await getStates(supabase, user.id, others) : new Map<string, ConnectionState>();
  // With picks, visitors always get the "Join Peerpop to see all creators" card under them.
  const total = picks.length ? Number.MAX_SAFE_INTEGER : (rows[0]?.total_count ?? 0);
  // Signed out: a first look only. The full list, more pages and profiles' work need a free account.
  const shown = user ? rows : guestView(rows, official);
  const pages = user ? Math.ceil(total / PAGE_SIZE) : 1;

  // Just joined lives here now (moved from Home, 23 Dec): newest members who filled in their city and what they do.
  const joiners = user && !isBrand && isPlain(filters) ? await getRecentFilledJoins(supabase, user.id) : [];
  return (
    <div className="flex flex-col gap-5">
      {joiners.length > 0 && (
        <section className="card overflow-hidden">
          <JustJoinedCards people={joiners} />
        </section>
      )}
      <CreatorNameSearch q={filters.q} />
      {isBrand && !filters.q && (
        <nav className="tabs self-start border border-line bg-card!" aria-label="Sort creators">
          <Link href={`/creators${toQueryString(filters, { sort: "audience", page: 1 })}`} className={filters.sort === "newest" ? "tab" : ACTIVE_TAB}>
            Biggest audience
          </Link>
          <Link href={`/creators${toQueryString(filters, { sort: "newest", page: 1 })}`} className={filters.sort === "newest" ? ACTIVE_TAB : "tab"}>
            New on Peerpop
          </Link>
        </nav>
      )}
      <div className="flex flex-col gap-2">
        <CreatorFilters filters={filters} />
        {/* Visitors who aren't signed in don't see how many creators there are (owner, 8 Dec). */}
        {user && total > 0 && (
          <p className="text-sm font-medium text-muted">
            {total} {total === 1 ? "creator" : "creators"}
          </p>
        )}
      </div>

      <section className="flex flex-col gap-4">
        {error ? (
          <p className="text-danger">Search isn&apos;t available right now. Please try again in a moment.</p>
        ) : rows.length === 0 ? (
          <div className="empty">
            <EmptyIcon icon={SearchIcon} />
            <p className="font-semibold text-ink">{filters.q ? `No creators named “${filters.q}”` : "No creators match"}</p>
            <p className="text-sm">
              {filters.q ? "Check the spelling, or try just the first name." : "Try removing a filter or picking another city."}
            </p>
            <Link href="/creators" className="btn-secondary btn-sm mt-1">
              Clear filters
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {shown.map((r) => (
                <CreatorCard
                  key={r.user_id}
                  row={r}
                  viewer={user ? (isBrand ? "brand" : r.user_id === user.id ? "me" : (states.get(r.user_id) ?? { kind: "none" })) : null}
                />
              ))}
            </div>
            {!user && total > shown.length && (
              <div className="card flex flex-col items-center gap-3 p-6 text-center">
                <p className="text-lg font-semibold">Join Peerpop to see all creators</p>
                <p className="text-sm text-muted">Sign up in 2 minutes to see every creator, their work, and connect.</p>
                <Link href={`/signup?next=${encodeURIComponent(`/creators${toQueryString(filters, {})}`)}`} className="btn-primary">
                  Join Peerpop
                </Link>
              </div>
            )}
            {pages > 1 && (
              <nav className="flex items-center justify-center gap-3 pt-2 text-sm">
                {filters.page > 1 && (
                  <Link href={`/creators${toQueryString(filters, { page: filters.page - 1 })}`} className="btn-secondary btn-sm">
                    <ChevronLeft size={16} aria-hidden /> Previous
                  </Link>
                )}
                <span className="text-muted">
                  Page {filters.page} of {pages}
                </span>
                {filters.page < pages && (
                  <Link href={`/creators${toQueryString(filters, { page: filters.page + 1 })}`} className="btn-secondary btn-sm">
                    Next <ChevronRight size={16} aria-hidden />
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}

/**
 * What a signed-out visitor sees: real members with a profile photo, highest followers first
 * (searchForGuests), never the Peerpop account.
 */
function guestView(rows: Row[], official: string[]) {
  const members = rows.filter((r) => !official.includes(r.user_id));
  return members.slice(0, GUEST_LIMIT);
}

function isPlain(f: SearchFilters) {
  return !f.q && !f.city && !f.niches.length && !f.skills.length && !f.langs.length && !f.followers && !f.collab && !f.verified && f.sort === "audience";
}

/** What Discover ranks against for a signed-in creator: their city, niches, skills and languages. */
async function myBasics(supabase: Awaited<ReturnType<typeof createClient>>, me: string) {
  const { data } = await supabase.from("creator_profiles").select("city_slug, niches, skills, languages").eq("user_id", me).maybeSingle();
  return {
    city_slug: (data?.city_slug as string | null) ?? null,
    niches: (data?.niches as string[] | null) ?? [],
    skills: (data?.skills as string[] | null) ?? [],
    languages: (data?.languages as string[] | null) ?? [],
  };
}
