import "server-only";
import { getAdminOverview } from "@/lib/admin/data";
import { welcomeRecipients } from "@/lib/admin/auto-welcome";
import { personalise, WELCOME_TEXT } from "@/lib/admin/broadcast";
import { canSendChat, recentChats } from "@/lib/admin/chat-cap";
import { officialSender } from "@/lib/admin/official";
import { createAdminClient } from "@/lib/supabase/admin";
import { COLLAB_ASK_ON, MERGED_WELCOME_ON, sendCollabAsks } from "@/lib/collabs/ask";
import { WELCOME_COLLAB_TEXT, WELCOME_HI } from "@/lib/collabs/ask-text";
import { hasJodiFit, isMatchable, jodiOfferMessage, lockedJodiMessage, pairKey, pickJodiOffers, pickStarterJodis, starterJodiMessage, type JodiCandidate, type JodiOffer } from "./match";

const DAY = 24 * 60 * 60 * 1000;
/** Members who get a Jodi list each run (twice a day), so replies stay easy to follow. */
export const JODI_PER_DAY = 20;
/** Partner options in one message; more are always on Home. */
export const JODI_OPTIONS = 5;
/** Times one creator can be shown as an option in a night, so nobody is flooded. */
const MAX_SHOWN = 4;
/** Rows saved before this were two-way pairs (both people messaged); after it, user_a is the person messaged. */
export const LISTS_FROM = Date.parse("2026-11-28T00:00:00Z");
/** Days before someone can get their next Jodi. */
export const JODI_WAIT_DAYS = 7;
/** New members get their first Jodis right after the welcome chat. Off until checked on Admin. */
export const STARTER_JODI_ON = false;
/** The welcome and first Jodis go out the moment someone signs up, instead of at 7:30 PM. Off until checked on Admin. */
export const INSTANT_WELCOME_ON = true;
/**
 * Automatic Jodi list chats (twice-daily lists and the first list after a profile is completed).
 * OFF since 6 Dec 2026: the user wants members to get only the welcome + the collab-partner chat.
 */
export const AUTO_JODI_ON = false;
/** Jodis in a new member's first message. */
const STARTER_OPTIONS = 3;
/** Wait after sign-up before the twice-daily run picks someone up, so the instant welcome goes first. */
const SETTLE_MS = 60 * 60 * 1000;
/** Members who haven't signed in for this long are skipped. */
const ACTIVE_DAYS = 30;
/** Only members who joined on or after this date get a Jodi; null means everyone. */
export const JODI_ONLY_JOINED_AFTER: string | null = null;

export type JodiPlan = {
  /** False until the jodi_suggestions table exists (SQL 23). Nothing is sent before that. */
  ready: boolean;
  offers: (JodiOffer & { message: string })[];
  /** New members getting the welcome tonight, with their first Jodis. */
  starters: (JodiOffer & { message: string })[];
  /** What someone signing up right now (nothing filled in yet) would get. */
  sample: string | null;
  eligible: number;
  past: { a: string; b: string; at: string; connected: boolean }[];
  /** Every Jodi suggested so far: how many pairs connected, and how many have a request waiting. */
  stats: { suggested: number; connected: number; requested: number };
  /** Members held back from a list this run because they hit the weekly chat limit. */
  capped: number;
  /** Members with a niche and followers who still never got a list, and why. */
  missing: { name: string | null; handle: string; followers: number; reason: string }[];
};

/**
 * Works out the next run's Jodi lists without sending anything. `newIds` are tonight's welcome recipients.
 * With `only`, plans just that one member's list (right after they complete their profile).
 */
export async function planJodis(now: number, newIds?: string[], only?: string): Promise<JodiPlan> {
  const db = createAdminClient();
  const [official, { users }, rows, cities, links, blocks, past] = await Promise.all([
    officialSender(db),
    getAdminOverview(now),
    db.from("creator_search_rows").select("user_id, niches, max_followers").limit(20000),
    db.from("cities").select("slug, name"),
    db.from("connections").select("from_user, to_user, status").in("status", ["pending", "accepted"]).limit(50000),
    db.from("blocks").select("blocker_id, blocked_id").limit(20000),
    db.from("jodi_suggestions").select("user_a, user_b, created_at").order("created_at", { ascending: false }).limit(20000),
  ]);
  const ready = !past.error;
  const stats = new Map((rows.data ?? []).map((r) => [r.user_id as string, r]));
  const cityName = new Map((cities.data ?? []).map((c) => [c.slug as string, c.name as string]));
  const accepted = new Set((links.data ?? []).filter((l) => l.status === "accepted").map((l) => pairKey(l.from_user, l.to_user)));
  const requested = new Set((links.data ?? []).filter((l) => l.status === "pending").map((l) => pairKey(l.from_user, l.to_user)));
  const suggestedPairs = new Set((past.data ?? []).map((s) => pairKey(s.user_a, s.user_b)));
  const jodiStats = {
    suggested: suggestedPairs.size,
    connected: [...suggestedPairs].filter((k) => accepted.has(k)).length,
    requested: [...suggestedPairs].filter((k) => requested.has(k)).length,
  };

  const avoid = new Set<string>([
    ...(links.data ?? []).map((l) => pairKey(l.from_user, l.to_user)),
    ...(blocks.data ?? []).map((b) => pairKey(b.blocker_id, b.blocked_id)),
    ...(past.data ?? []).map((s) => pairKey(s.user_a, s.user_b)),
  ]);
  // Whoever was messaged in the last week waits for their next list.
  const busy = new Set(
    (past.data ?? [])
      .filter((s) => now - Date.parse(s.created_at) < JODI_WAIT_DAYS * DAY)
      .flatMap((s) => (Date.parse(s.created_at) < LISTS_FROM ? [s.user_a as string, s.user_b as string] : [s.user_a as string])),
  );

  const isActive = (u: (typeof users)[number]) => !!u.lastSeen && now - Date.parse(u.lastSeen) < ACTIVE_DAYS * DAY;
  const people: JodiCandidate[] = users
    .filter(
      (u) =>
        u.id !== official.id &&
        !official.blocked.has(u.id) &&
        !!u.handle &&
        // The member who just completed their profile is always in, however new.
        (u.id === only || (now - Date.parse(u.joined) > SETTLE_MS && isActive(u))) &&
        (!JODI_ONLY_JOINED_AFTER || Date.parse(u.joined) >= Date.parse(JODI_ONLY_JOINED_AFTER)) &&
        stats.has(u.id),
    )
    .map((u) => {
      const s = stats.get(u.id)!;
      return {
        id: u.id,
        name: u.name,
        handle: u.handle!,
        city: u.city,
        cityName: u.city ? (cityName.get(u.city) ?? null) : null,
        niches: (s.niches as string[] | null) ?? [],
        followers: Number(s.max_followers ?? 0),
        connections: u.connections,
        joined: u.joined,
      };
    });

  // The weekly limit on Peerpop chats: people at it wait for next week's list.
  const chats = official.id ? await recentChats(db, official.id, now) : new Map<string, number>();
  // Anyone who was ever sent a list (or, before lists, was in a pair).
  const listed = new Set((past.data ?? []).flatMap((s) => (Date.parse(s.created_at) < LISTS_FROM ? [s.user_a as string, s.user_b as string] : [s.user_a as string])));
  // A member's first ever list always goes out, like the welcome; later lists respect the limit.
  const capped = people.filter((p) => listed.has(p.id) && !busy.has(p.id) && !canSendChat(chats.get(p.id) ?? 0, "list")).map((p) => p.id);
  const notMe = only ? people.filter((p) => p.id !== only).map((p) => p.id) : [];
  const offers = pickJodiOffers(people, {
    busy: new Set([...busy, ...capped, ...notMe]),
    avoid,
    maxPairs: JODI_PER_DAY,
    perPerson: JODI_OPTIONS,
    maxShown: MAX_SHOWN,
    first: new Set(people.filter((p) => !listed.has(p.id)).map((p) => p.id)),
  }).map((offer) => ({
    ...offer,
    message: jodiOfferMessage(offer),
  }));
  // A new member's own details, even before they appear in search.
  const asCandidate = (id: string): JodiCandidate | null => {
    const u = users.find((x) => x.id === id);
    if (!u?.handle) return null;
    const s = stats.get(id);
    return {
      id,
      name: u.name,
      handle: u.handle,
      city: u.city,
      cityName: u.city ? (cityName.get(u.city) ?? null) : null,
      niches: (s?.niches as string[] | null) ?? [],
      followers: Number(s?.max_followers ?? 0),
      connections: u.connections,
      joined: u.joined,
    };
  };
  const welcomeIds = newIds ?? welcomeRecipients(users, official, now).map((p) => p.id);
  // Without a niche and a follower count we can't match well, so their Jodis stay locked until they add them.
  const waiting = Math.min(STARTER_OPTIONS, people.filter((p) => p.niches.length && p.followers > 0).length);
  const firstJodis = (me: JodiCandidate): (JodiOffer & { message: string }) | null => {
    if (!isMatchable(me)) return waiting ? { to: me, options: [], message: lockedJodiMessage(me.name, waiting) } : null;
    const offer = pickStarterJodis(me, people, avoid, STARTER_OPTIONS);
    return offer ? { ...offer, message: starterJodiMessage(offer) } : null;
  };
  const starters = welcomeIds
    .map(asCandidate)
    .map((me) => (me ? firstJodis(me) : null))
    .filter((o) => o !== null);
  const fresh: JodiCandidate = { id: "sample", name: "Riya", handle: "riya", city: null, cityName: null, niches: [], followers: 0, connections: 0, joined: new Date(now).toISOString() };
  const sampleOffer = firstJodis(fresh);
  const handle = new Map(users.map((u) => [u.id, u.handle ?? u.name ?? "?"]));
  // Safety check: complete members who never got a list, and what's holding each one back.
  const inRun = new Set(offers.map((o) => o.to.id));
  const peopleById = new Map(people.map((p) => [p.id, p]));
  const missing = users
    .filter((u) => u.id !== official.id && !official.blocked.has(u.id) && !!u.handle && !listed.has(u.id) && !inRun.has(u.id))
    .map((u) => ({ u, me: peopleById.get(u.id) ?? asCandidate(u.id) }))
    .filter((x): x is { u: (typeof users)[number]; me: JodiCandidate } => !!x.me && isMatchable(x.me))
    .map(({ u, me }) => ({
      name: me.name,
      handle: me.handle,
      followers: me.followers,
      reason: !stats.has(u.id)
        ? "Profile is private (not in search)"
        : now - Date.parse(u.joined) <= SETTLE_MS
          ? "Just joined, gets them in a moment"
          : !isActive(u)
            ? `Not signed in for ${ACTIVE_DAYS} days`
            : !hasJodiFit(me, people, avoid)
                ? "No creator within 3x their size with a matching niche yet"
                : `Next run (max ${JODI_PER_DAY} members per run)`,
    }));
  return {
    ready,
    offers,
    missing,
    stats: jodiStats,
    capped: capped.length,
    starters,
    sample: sampleOffer?.message ?? null,
    eligible: people.filter((p) => p.niches.length && p.followers > 0).length,
    past: (past.data ?? []).slice(0, 50).map((s) => ({
      a: handle.get(s.user_a) ?? "?",
      b: handle.get(s.user_b) ?? "?",
      at: s.created_at,
      connected: accepted.has(pairKey(s.user_a, s.user_b)),
    })),
  };
}

/** Twice a day: saves this run's Jodi lists and sends each member theirs as a chat from the Peerpop account. */
export async function sendAutoJodis(now: number): Promise<number> {
  if (!AUTO_JODI_ON) return 0;
  const plan = await planJodis(now);
  if (!plan.ready || plan.offers.length === 0) return 0;
  const db = createAdminClient();
  const official = await officialSender(db);
  if (!official.id) return 0;
  let sent = 0;
  for (const offer of plan.offers) {
    // Saving first means a retry can never suggest the same two people twice.
    const { data: saved, error } = await db
      .from("jodi_suggestions")
      .insert(offer.options.map((o) => ({ user_a: offer.to.id, user_b: o.b.id })))
      .select("id");
    if (error || !saved?.length) {
      console.error("jodi save", error);
      continue;
    }
    const { error: msgError } = await db.from("messages").insert({ sender_id: official.id, recipient_id: offer.to.id, body: offer.message });
    if (msgError) console.error("jodi message", msgError);
    else sent++;
  }
  return sent;
}

/**
 * The moment a member's profile has a niche and followers: their first Jodi list, if they never had one.
 * Safe to call after any profile save; it does nothing for members who already had a list.
 */
export async function sendFirstJodiList(userId: string, now: number): Promise<boolean> {
  if (!AUTO_JODI_ON) return false;
  const db = createAdminClient();
  const [{ count, error }, { data: me }] = await Promise.all([
    db.from("jodi_suggestions").select("id", { count: "exact", head: true }).eq("user_a", userId),
    db.from("creator_search_rows").select("niches, max_followers").eq("user_id", userId).maybeSingle(),
  ]);
  if (error || count !== 0) return false;
  if (!me || !isMatchable({ niches: (me.niches as string[] | null) ?? [], followers: Number(me.max_followers ?? 0) })) return false;
  const plan = await planJodis(now, [], userId);
  const offer = plan.offers.find((o) => o.to.id === userId);
  if (!plan.ready || !offer) return false;
  const official = await officialSender(db);
  if (!official.id) return false;
  const { error: saveError } = await db.from("jodi_suggestions").insert(offer.options.map((o) => ({ user_a: userId, user_b: o.b.id })));
  if (saveError) {
    console.error("first jodi save", saveError);
    return false;
  }
  const { error: msgError } = await db.from("messages").insert({ sender_id: official.id, recipient_id: userId, body: offer.message });
  if (msgError) console.error("first jodi message", msgError);
  return !msgError;
}

/** A new member's first Jodis, worked out before their welcome goes out. */
export async function planStarterJodis(now: number, ids: string[]) {
  const plan = await planJodis(now, ids);
  return plan.ready ? plan.starters : [];
}

/** Sends each new member their first Jodis, right after the welcome chat. */
export async function sendStarterJodis(starters: JodiPlan["starters"]): Promise<number> {
  const db = createAdminClient();
  const official = await officialSender(db);
  if (!official.id) return 0;
  let sent = 0;
  for (const offer of starters) {
    // A locked teaser has no options to remember.
    const { error } = offer.options.length
      ? await db.from("jodi_suggestions").insert(offer.options.map((o) => ({ user_a: offer.to.id, user_b: o.b.id })))
      : { error: null };
    if (error) {
      console.error("starter jodi save", error);
      continue;
    }
    const { error: msgError } = await db.from("messages").insert({ sender_id: official.id, recipient_id: offer.to.id, body: offer.message });
    if (msgError) console.error("starter jodi message", msgError);
    else sent++;
  }
  return sent;
}

/**
 * Right after someone signs up: the Peerpop welcome chat, then their first Jodis
 * (or, with COLLAB_ASK_ON, "what kind of collab partner do you need?").
 * Also the safety net on every Home visit: it checks this one person directly
 * (never a capped "everyone Peerpop wrote to" list), so it sends only if Peerpop never wrote to them.
 * Returns true when it sent the welcome.
 */
export async function welcomeNewMember(userId: string, now: number): Promise<boolean> {
  if (!INSTANT_WELCOME_ON) return false;
  const db = createAdminClient();
  const { data: official, error: officialError } = await db.from("official_accounts").select("user_id").order("created_at").limit(1).maybeSingle();
  if (officialError) throw officialError;
  const officialId = (official?.user_id as string | undefined) ?? null;
  if (!officialId || officialId === userId) return false;
  const [sent, blocks, me] = await Promise.all([
    db.from("messages").select("id").eq("sender_id", officialId).eq("recipient_id", userId).limit(1),
    db
      .from("blocks")
      .select("blocker_id")
      .or(`and(blocker_id.eq.${officialId},blocked_id.eq.${userId}),and(blocker_id.eq.${userId},blocked_id.eq.${officialId})`)
      .limit(1),
    db.from("creator_profiles").select("display_name").eq("user_id", userId).maybeSingle(),
  ]);
  if (sent.error) throw sent.error;
  if (blocks.error) throw blocks.error;
  if (me.error) throw me.error;
  // No profile yet (the chat needs one), already heard from Peerpop, or a block: nothing to send.
  if (!me.data || (sent.data ?? []).length > 0 || (blocks.data ?? []).length > 0) return false;
  const name = (me.data.display_name as string | undefined) ?? null;
  const starters = COLLAB_ASK_ON ? [] : await planStarterJodis(now, [userId]);
  const { error } = await db.from("messages").insert({ sender_id: officialId, recipient_id: userId, body: personalise(MERGED_WELCOME_ON ? WELCOME_COLLAB_TEXT : COLLAB_ASK_ON ? WELCOME_HI : WELCOME_TEXT, name) });
  if (error) throw error;
  if (COLLAB_ASK_ON && !MERGED_WELCOME_ON) await sendCollabAsks(db, officialId, [{ id: userId, name }]);
  else if (starters.length) await sendStarterJodis(starters);
  return true;
}
