import "server-only";
import { CITIES, labelFor } from "@/lib/catalog";
import { createAdminClient } from "@/lib/supabase/admin";

type Db = ReturnType<typeof createAdminClient>;

/**
 * "Top creator cities" Spotlight editions (owner, 25 Dec): when an edition's theme names cities,
 * its creators show grouped by their city, each city with its number of creators that opens
 * that city's list on Find creators.
 */
export function isCityEdition(category: string | null | undefined) {
  return /\bcit(y|ies)\b/i.test(category ?? "");
}

export type CityGroup<C> = {
  slug: string | null;
  name: string;
  /** Creators in this city on Find creators (same list the link opens). */
  count: number | null;
  href: string | null;
  creators: C[];
};

/** Groups creators by their city, in the order the admin added them, with each city's creator count. */
export async function cityGroups<C extends { user_id: string }>(
  creators: C[],
  db: Db = createAdminClient(),
): Promise<CityGroup<C>[]> {
  if (!creators.length) return [];
  const { data } = await db
    .from("creator_profiles")
    .select("user_id, city_slug")
    .in(
      "user_id",
      creators.map((c) => c.user_id),
    );
  const cityOf = new Map(
    ((data ?? []) as { user_id: string; city_slug: string | null }[]).map(
      (p) => [p.user_id, p.city_slug],
    ),
  );
  const groups = new Map<string, CityGroup<C>>();
  for (const c of creators) {
    const slug = cityOf.get(c.user_id) ?? null;
    const key = slug ?? "";
    if (!groups.has(key)) {
      groups.set(key, {
        slug,
        name: slug ? labelFor(CITIES, slug) : "More creators",
        count: null,
        href: slug ? `/creators?city=${encodeURIComponent(slug)}` : null,
        creators: [],
      });
    }
    groups.get(key)!.creators.push(c);
  }
  const list = [...groups.values()];
  // The same rows Find creators lists, so the number matches what the link opens.
  await Promise.all(
    list
      .filter((g) => g.slug)
      .map(async (g) => {
        const { count } = await db
          .from("creator_search_rows")
          .select("user_id", { count: "exact", head: true })
          .eq("city_slug", g.slug!);
        g.count = count ?? null;
      }),
  );
  // Cities first, creators with no city last.
  return list.sort((a, b) => Number(!a.slug) - Number(!b.slug));
}
