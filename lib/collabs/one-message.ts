/**
 * Who still needs Peerpop's one automatic message (welcome + "what kind of collab partner are you looking for?").
 * Pure, so it can be tested. "Already asked" is read from the chats themselves (ASK_MARKER), so nobody gets it twice.
 * - welcome: never heard from Peerpop → the merged welcome + collab question
 * - ask: got an older welcome before the merged message went live (6 Dec 2:50 PM IST) but never the collab question
 */
export type OneMessagePerson = { id: string; name: string | null; handle: string | null; joined: string };

/** Gives a new sign-up time to get the instant message first. */
export const ONE_MESSAGE_SETTLE = 60 * 60 * 1000;

export function planOneMessage(
  people: OneMessagePerson[],
  officialId: string,
  blocked: Set<string>,
  messaged: Set<string>,
  asked: Set<string>,
  now: number,
): { welcome: OneMessagePerson[]; ask: OneMessagePerson[] } {
  const due = people.filter(
    (p) => p.id !== officialId && !!p.handle && !blocked.has(p.id) && !asked.has(p.id) && now - Date.parse(p.joined) > ONE_MESSAGE_SETTLE,
  );
  return { welcome: due.filter((p) => !messaged.has(p.id)), ask: due.filter((p) => messaged.has(p.id)) };
}
