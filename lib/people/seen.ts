// People suggestions already shown this browser session (session cookies: gone when the browser closes).
// One cookie per page, and each page only looks at the OTHER page's list, so suggestions don't
// reshuffle under you after a Connect tap, but Network doesn't repeat the faces Home just showed.
export type SeenWhere = "home" | "network";
export const seenCookie = (where: SeenWhere) => `pp_seen_${where}`;
export const SEEN_PEOPLE_MAX = 40;

const ID = /^[0-9a-f-]{36}$/i;

export function parseSeen(value: string | undefined | null): Set<string> {
  return new Set((value ?? "").split(".").filter((id) => ID.test(id)));
}

/** Adds the newly shown ids, keeping only the latest SEEN_PEOPLE_MAX. */
export function addSeen(value: string | undefined | null, ids: readonly string[]): string {
  const all = [...parseSeen(value)].filter((id) => !ids.includes(id));
  return [...all, ...ids.filter((id) => ID.test(id))].slice(-SEEN_PEOPLE_MAX).join(".");
}
