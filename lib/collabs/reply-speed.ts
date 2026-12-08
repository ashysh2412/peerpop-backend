/**
 * How a collab's poster answers "I'm in" requests, from the requests alone (no extra data stored).
 * - "quiet": someone has waited over a week, and the poster hasn't answered anyone in that week.
 *   Quiet collabs leave the homepage Live Collabs and go to the end of the Collabs list, so new
 *   members apply where they'll get an answer. They come back as soon as the poster answers.
 * - "fast": the poster has answered, always within 3 days, and nobody is waiting longer than that.
 */
export type ReplySpeed = "fast" | "quiet" | null;

export type InterestTimes = { status: string; created_at: string; responded_at: string | null };

const DAY = 24 * 3600 * 1000;
export const QUIET_AFTER_DAYS = 7;
export const FAST_WITHIN_DAYS = 3;

export function replySpeed(interests: InterestTimes[], now: number): ReplySpeed {
  const pending = interests.filter((i) => i.status === "pending");
  const answered = interests.filter((i) => i.status !== "pending" && i.responded_at);
  const oldestWait = Math.max(0, ...pending.map((i) => now - Date.parse(i.created_at)));
  const answeredLately = answered.some((i) => now - Date.parse(i.responded_at!) < QUIET_AFTER_DAYS * DAY);
  if (oldestWait > QUIET_AFTER_DAYS * DAY && !answeredLately) return "quiet";
  const quick = answered.every((i) => Date.parse(i.responded_at!) - Date.parse(i.created_at) <= FAST_WITHIN_DAYS * DAY);
  if (answered.length > 0 && quick && oldestWait <= FAST_WITHIN_DAYS * DAY) return "fast";
  return null;
}
