// The shared pastel set (--tint-1..5 in globals.css), also used by group badges.
const TINTS = ["bg-tint-1", "bg-tint-2", "bg-tint-3", "bg-tint-4", "bg-tint-5"] as const;

/** A soft background for someone without a photo, the same every time for the same name or handle. */
export function tintFor(key: string) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}
