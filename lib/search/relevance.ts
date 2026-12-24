// Discover for signed-in creators: most relevant first, not just the biggest follower count.
// Pure, so it can be tested. Uses the same true reasons as People You Should Know.
import { type Candidate, type Me, reasonsFor } from "@/lib/people/reasons";

export type Rankable = Omit<Candidate, "skills" | "languages" | "created_at" | "active_week"> & {
  skills?: string[] | null;
  languages?: string[] | null;
  created_at?: string | null;
  active_week?: boolean | null;
  max_followers?: number | null;
};

/** Skills, city, category (niche), language and recent activity first; followers only break ties. */
export function relevanceScore(r: Rankable, me: Me, now: number): number {
  const c: Candidate = {
    ...r,
    skills: r.skills ?? [],
    languages: r.languages ?? [],
    created_at: r.created_at ?? new Date(0).toISOString(),
    active_week: !!r.active_week,
  };
  const reasons = reasonsFor(c, me, 0, now).reduce((n, x) => n + x.weight, 0);
  // A photo and a filled-in profile make a card worth opening.
  const filled = (r.photo_path ? 1 : 0) + (r.niches.length ? 0.5 : 0);
  return reasons + filled;
}

export function rankByRelevance<T extends Rankable>(rows: T[], me: Me, now: number): T[] {
  return rows
    .map((r, i) => ({ r, i, s: relevanceScore(r, me, now) }))
    .sort((a, b) => b.s - a.s || (b.r.max_followers ?? -1) - (a.r.max_followers ?? -1) || a.i - b.i)
    .map((x) => x.r);
}
