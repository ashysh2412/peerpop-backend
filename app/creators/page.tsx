import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, Search as SearchIcon } from "lucide-react";
import { EmptyIcon } from "@/components/empty-icon";
import Link from "next/link";
import { Suspense } from "react";
import { CreatorFilters } from "@/components/creator-filters";
import { CreatorNameSearch } from "@/components/creator-name-search";
import { CreatorCard, type CreatorRow as Row } from "@/components/creator-card";
import { getStates, type ConnectionState } from "@/lib/connections/data";
import { PAGE_SIZE, parseFilters, toQueryString, toRpcArgs } from "@/lib/search/params";
import { searchByName } from "@/lib/search/by-name";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/supabase/session";
import { CreatorsSkeleton } from "@/components/skeleton";

export const metadata: Metadata = { title: "Find creators · Peerpop" };

export default function CreatorsPage({ searchParams }: PageProps<"/creators">) {
  return (
    <main className="page flex flex-col gap-6">
      <div>
        <h1 className="page-title">Find creators</h1>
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
  const { data, error } = filters.q
    ? await searchByName(supabase, { ...filters, q: filters.q })
    : await supabase.rpc("search_creators", toRpcArgs(filters));
  const rows = (data ?? []) as Row[];
  const {
    data: { user },
  } = await getSessionUser(supabase);
  const others = rows.map((r) => r.user_id).filter((id) => id !== user?.id);
  const states = user ? await getStates(supabase, user.id, others) : new Map<string, ConnectionState>();
  const total = rows[0]?.total_count ?? 0;
  const pages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="flex flex-col gap-5">
      <CreatorNameSearch q={filters.q} />
      <div className="flex flex-col gap-2">
        <CreatorFilters filters={filters} />
        {total > 0 && (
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
              {rows.map((r) => (
                <CreatorCard
                  key={r.user_id}
                  row={r}
                  viewer={user ? (r.user_id === user.id ? "me" : (states.get(r.user_id) ?? { kind: "none" })) : null}
                />
              ))}
            </div>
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
