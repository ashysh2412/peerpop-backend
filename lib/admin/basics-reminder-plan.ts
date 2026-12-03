/** Who gets the automatic "add your city and niche" chat. Pure, so it can be tested. */
import { pickRecipients, type BroadcastPerson } from "./broadcast";

const DAY = 24 * 3600 * 1000;

/** Days after joining for each reminder: [3] = once, [3, 10] = twice. */
export const BASICS_REMINDER_DAYS: number[] = [3];
/** At least this long between two reminders to the same person. */
const GAP_DAYS = 7;

/** A line only this message has, so we can tell it was sent (by hand or automatically). */
export const BASICS_MARKER = "📍 Aapki city";

export type SentReminder = { to: string; at: string };

export function basicsReminderRecipients(
  people: (BroadcastPerson & { joined: string })[],
  officialId: string,
  blocked: Set<string>,
  sent: SentReminder[],
  now: number,
  days: number[] = BASICS_REMINDER_DAYS,
): BroadcastPerson[] {
  const count = new Map<string, number>();
  const last = new Map<string, number>();
  for (const s of sent) {
    count.set(s.to, (count.get(s.to) ?? 0) + 1);
    last.set(s.to, Math.max(last.get(s.to) ?? 0, Date.parse(s.at)));
  }
  const joined = new Map(people.map((p) => [p.id, Date.parse(p.joined)]));
  return pickRecipients(people, "basics", officialId, blocked).filter((p) => {
    const n = count.get(p.id) ?? 0;
    if (n >= days.length) return false;
    if (now - (joined.get(p.id) ?? now) < days[n] * DAY) return false;
    return now - (last.get(p.id) ?? 0) >= GAP_DAYS * DAY;
  });
}
