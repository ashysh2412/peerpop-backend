/** How long a new collab stays open, and how much "Keep open" adds (owner, 8 Dec 2026: 14 days, was 30). */
export const OPEN_DAYS = 14;
/** The poster sees "Keep open 14 more days" once their collab is this close to closing (or already closed by time). */
export const EXTEND_FROM_DAYS = 5;

const DAY = 24 * 3600 * 1000;

export function closesAtFrom(now: number) {
  return new Date(now + OPEN_DAYS * DAY).toISOString();
}

/** "Closes today", "Closes tomorrow", "Closes in 5 days"; null once it has closed. */
export function closesLabel(closesAt: string, now: number) {
  const left = Date.parse(closesAt) - now;
  if (left <= 0) return null;
  const days = Math.ceil(left / DAY);
  if (days <= 1) return left < 12 * 3600 * 1000 ? "Closes today" : "Closes tomorrow";
  return `Closes in ${days} days`;
}

/** The poster can add 14 days when the collab closes within 5 days or has already run out of time. */
export function canExtend(c: { status: string; closes_at: string }, now: number) {
  return c.status === "open" && Date.parse(c.closes_at) - now <= EXTEND_FROM_DAYS * DAY;
}
