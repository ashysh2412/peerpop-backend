// "People You Should Know" on Home: who to add to your network, each with true reasons.
// Pure, so it can be tested. Follower counts are deliberately not used.
import { LANGUAGES, SKILLS, labelFor } from "@/lib/catalog";

export type Candidate = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  city_slug: string | null;
  niches: string[];
  skills: string[];
  languages: string[];
  created_at: string;
  active_week: boolean;
};

export type Me = { city_slug: string | null; niches: string[]; skills: string[]; languages: string[] };

export type Reason = { kind: "mutual" | "city" | "industry" | "skill" | "language" | "active" | "new"; text: string; weight: number };

export type PersonToKnow = Candidate & { mutual: number; reasons: Reason[] };

/** Behind-the-camera and support skills: someone with one of these complements a creator who doesn't have it. */
const SUPPORT_SKILLS = new Set([
  "editor",
  "videographer",
  "photographer",
  "scriptwriter",
  "graphic_designer",
  "makeup_artist",
  "animator",
  "drone_pilot",
  "director",
  "choreographer",
]);

/** Hindi and English are shared by almost everyone, so only regional languages count as a reason. */
const COMMON_LANGUAGES = new Set(["hindi", "english"]);

const WEEK = 7 * 864e5;

/** Every true reason, strongest first. `mutual` comes from the mutual_connections RPC (0 when unknown). */
export function reasonsFor(p: Candidate, me: Me, mutual: number, now: number): Reason[] {
  const out: Reason[] = [];
  if (mutual > 0) out.push({ kind: "mutual", text: `${mutual} mutual connection${mutual === 1 ? "" : "s"}`, weight: 4 });
  if (me.city_slug && p.city_slug === me.city_slug) out.push({ kind: "city", text: "Based in your city", weight: 3 });
  if (p.niches.some((n) => me.niches.includes(n))) out.push({ kind: "industry", text: "Works in your industry", weight: 3 });
  // Only when we know what you do: an editor complements a creator, not someone whose profile is empty.
  if (me.niches.length || me.skills.length) {
    const skill = p.skills.find((s) => SUPPORT_SKILLS.has(s) && !me.skills.includes(s));
    if (skill) out.push({ kind: "skill", text: `Complementary skill: ${labelFor(SKILLS, skill)}`, weight: 2 });
  }
  const lang = p.languages.find((l) => !COMMON_LANGUAGES.has(l) && me.languages.includes(l));
  if (lang) out.push({ kind: "language", text: `Speaks ${labelFor(LANGUAGES, lang)}`, weight: 1 });
  if (p.active_week) out.push({ kind: "active", text: "Active this week", weight: 1 });
  else if (now - Date.parse(p.created_at) < WEEK) out.push({ kind: "new", text: "New on Peerpop", weight: 1 });
  return out.sort((a, b) => b.weight - a.weight);
}

const score = (r: Reason[]) => r.reduce((s, x) => s + x.weight, 0);

/** Has the person said what they do? Empty profiles aren't suggested. */
export function hasBasics(p: Pick<Candidate, "niches" | "skills">) {
  return p.niches.length > 0 || p.skills.length > 0;
}

/**
 * Rank candidates: most and strongest reasons first, then active this week, then newest.
 * Only people with what they do filled in and at least one reason.
 */
export function rankPeople(cands: Candidate[], me: Me, mutuals: Record<string, number>, now: number, limit = 6): PersonToKnow[] {
  return cands
    .filter(hasBasics)
    .map((p) => {
      const mutual = mutuals[p.user_id] ?? 0;
      return { ...p, mutual, reasons: reasonsFor(p, me, mutual, now) };
    })
    .filter((p) => p.reasons.length > 0)
    .sort(
      (a, b) =>
        score(b.reasons) - score(a.reasons) ||
        Number(b.active_week) - Number(a.active_week) ||
        Date.parse(b.created_at) - Date.parse(a.created_at),
    )
    .slice(0, limit);
}

/**
 * People already shown this browser session go to the back, so the same faces don't follow you
 * from Home to Network to Discover. Nobody is dropped: if everyone was seen, the order is as ranked.
 */
export function freshFirst<T extends { user_id: string }>(people: T[], seen: ReadonlySet<string>, limit: number): T[] {
  const fresh = people.filter((p) => !seen.has(p.user_id));
  const old = people.filter((p) => seen.has(p.user_id));
  return [...fresh, ...old].slice(0, limit);
}

/** Before mutual connections are known: a rough first pick of who's worth asking the RPC about. */
export function shortlist(cands: Candidate[], me: Me, now: number, n: number) {
  return rankPeople(cands, me, {}, now, n);
}
