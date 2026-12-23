// Optional post type, picked inside the expanded post box (SQL 41). General update is the default
// and is stored as empty, so older posts and untouched posts look the same.
export const POST_TYPES = [
  ["general", "General update", ""],
  ["showcase", "Showcase your work", "Work showcase"],
  ["achievement", "Share an achievement", "Achievement"],
  ["ask", "Ask the community", "Question"],
  ["experience", "Share your experience", "Experience"],
  ["talent", "Find creative talent", "Looking for talent"],
] as const;

export type PostType = (typeof POST_TYPES)[number][0];

/** The value to save: null for General update or anything unknown. */
export function postTypeToSave(v: unknown): Exclude<PostType, "general"> | null {
  const found = POST_TYPES.find(([t]) => t === v);
  return found && found[0] !== "general" ? found[0] : null;
}

/** The small word shown next to the time on a post ("Achievement"), or "" for general updates. */
export function postTypeTag(v: string | null | undefined): string {
  return POST_TYPES.find(([t]) => t === v)?.[2] ?? "";
}
