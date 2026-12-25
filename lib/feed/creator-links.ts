// Finds Peerpop creator profile links (www.peerpop.in/creators/<handle>) in a post's text,
// so a Peerpop-account post that lists creators can show a Connect button for each. Pure, so it can be tested.

const CREATOR_LINK = /(?:https?:\/\/)?(?:www\.)?peerpop\.in\/creators\/([a-z0-9_]{3,30})(?![a-z0-9_])/gi;

/** The most creators one post shows Connect buttons for. */
export const POST_CREATORS_MAX = 40;

export type CreatorGroup = { label: string; handles: string[] };

/**
 * Creators grouped under the heading line above them ("✂️ Editors", then one link per line).
 * Each handle once, in the order it first appears; groups without a heading get an empty label.
 */
export function creatorGroups(text: string): CreatorGroup[] {
  const seen = new Set<string>();
  const groups: CreatorGroup[] = [];
  let heading = "";
  let current: CreatorGroup | null = null;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const found = [...line.matchAll(CREATOR_LINK)].map((m) => m[1].toLowerCase());
    if (found.length === 0) {
      heading = line.slice(0, 40);
      current = null;
      continue;
    }
    for (const h of found) {
      if (seen.has(h) || seen.size >= POST_CREATORS_MAX) continue;
      seen.add(h);
      if (!current) groups.push((current = { label: heading, handles: [] }));
      current.handles.push(h);
    }
  }
  return groups;
}

/** Every linked handle, in order, without repeats. */
export function creatorHandles(text: string): string[] {
  return creatorGroups(text).flatMap((g) => g.handles);
}
