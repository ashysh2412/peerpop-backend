import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { type Candidate, type Me, type PersonToKnow, freshFirst, hasBasics, rankPeople, shortlist } from "./reasons";

type Client = Awaited<ReturnType<typeof createClient>>;

const COLUMNS = "user_id, handle, display_name, photo_path, city_slug, niches, skills, languages, created_at, active_week";

/** Everyone I'm connected to or waiting on (either way), plus the Peerpop account: never suggested. */
async function skipList(supabase: Client, me: string) {
  const [{ data: links }, { data: official }] = await Promise.all([
    supabase.from("connections").select("from_user, to_user").or(`from_user.eq.${me},to_user.eq.${me}`).in("status", ["pending", "accepted"]),
    supabase.from("official_accounts").select("user_id"),
  ]);
  return new Set([me, ...(links ?? []).flatMap((l) => [l.from_user as string, l.to_user as string]), ...(official ?? []).map((o) => o.user_id as string)]);
}

function clean(rows: unknown[] | null): Candidate[] {
  return ((rows ?? []) as Candidate[]).map((r) => ({
    ...r,
    niches: r.niches ?? [],
    skills: r.skills ?? [],
    languages: r.languages ?? [],
    active_week: !!r.active_week,
  }));
}

/** "People You Should Know": up to 6 listed creators with true reasons (mutual connections, city, industry, skill, language, activity). */
export async function getPeopleToKnow(
  supabase: Client,
  me: string,
  profile: Me,
  connections: number,
  now: number,
  opts: { seen?: ReadonlySet<string>; limit?: number } = {},
): Promise<PersonToKnow[]> {
  const limit = opts.limit ?? 6;
  const [skip, { data }] = await Promise.all([
    skipList(supabase, me),
    supabase.from("creator_search_rows").select(COLUMNS).order("created_at", { ascending: false }).limit(400),
  ]);
  const cands = clean(data).filter((c) => !skip.has(c.user_id));
  // Mutual connections need one small lookup per person, so only the best dozen are checked, and only if I have connections.
  const mutuals: Record<string, number> = {};
  if (connections > 0) {
    const ask = [...new Set([...shortlist(cands, profile, now, 8), ...cands.filter(hasBasics).slice(0, 4)].map((c) => c.user_id))];
    const counts = await Promise.all(
      ask.map(async (id) => {
        const { data: ids } = await supabase.rpc("mutual_connections", { other: id });
        return [id, ((ids as string[] | null) ?? []).length] as const;
      }),
    );
    for (const [id, n] of counts) mutuals[id] = n;
  }
  return freshFirst(rankPeople(cands, profile, mutuals, now, limit * 3), opts.seen ?? new Set(), limit);
}

export type Joiner = Pick<Candidate, "user_id" | "handle" | "display_name" | "photo_path" | "city_slug" | "niches" | "skills">;

/** "Just joined": the newest listed creators with a city and what they do filled in, that I'm not connected to yet. */
export async function getRecentFilledJoins(supabase: Client, me: string, limit = 10): Promise<Joiner[]> {
  const [skip, { data }] = await Promise.all([
    skipList(supabase, me),
    supabase
      .from("creator_profiles")
      .select("user_id, handle, display_name, photo_path, city_slug, niches, skills")
      .eq("is_listed", true)
      .not("city_slug", "is", null)
      .order("created_at", { ascending: false })
      .limit(80),
  ]);
  return ((data ?? []) as Joiner[])
    .map((p) => ({ ...p, niches: p.niches ?? [], skills: p.skills ?? [] }))
    .filter((p) => !skip.has(p.user_id) && hasBasics(p))
    .slice(0, limit);
}
