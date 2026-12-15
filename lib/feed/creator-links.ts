// Finds Peerpop creator profile links (www.peerpop.in/creators/<handle>) in a post's text,
// so a Peerpop-account post that lists creators can show a Connect button for each. Pure, so it can be tested.

const CREATOR_LINK = /(?:https?:\/\/)?(?:www\.)?peerpop\.in\/creators\/([a-z0-9_]{3,30})(?![a-z0-9_])/gi;

/** The most creators one post shows Connect buttons for. */
export const POST_CREATORS_MAX = 30;

/** Handles in the order they first appear, without repeats. */
export function creatorHandles(text: string): string[] {
  const seen = new Set<string>();
  for (const m of text.matchAll(CREATOR_LINK)) {
    seen.add(m[1].toLowerCase());
    if (seen.size >= POST_CREATORS_MAX) break;
  }
  return [...seen];
}
