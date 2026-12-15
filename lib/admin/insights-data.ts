import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { allCreatorAuthUsers } from "./data";
import { BASICS_MARKER } from "./basics-reminder-plan";
import { computeInsights, type MemberFacts, type Question } from "./insights";

const DAY = 24 * 60 * 60 * 1000;
const WELCOME_MARKER = "Welcome to Peerpop";

type Db = ReturnType<typeof createAdminClient>;

/** Reads every row, 1,000 at a time (Supabase caps each request at 1,000 rows). */
async function all<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  for (let from = 0; from < 500_000; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error || !data) break;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

const t = (s: string | null | undefined) => (s ? Date.parse(s) : 0);

/** Everything Admin → Insights shows. Read-only, uses the secret key: call only after checking the viewer is an admin. */
export async function getInsights(now: number) {
  const db: Db = createAdminClient();
  const [authUsers, official, profiles, search, jodis, connections, messages, posts, interests] = await Promise.all([
    allCreatorAuthUsers(db),
    all((a, b) => db.from("official_accounts").select("user_id").range(a, b)),
    all((a, b) => db.from("creator_profiles").select("user_id, photo_path, city_slug, bio, niches, skills").order("user_id").range(a, b)),
    all((a, b) => db.from("creator_search_rows").select("user_id, max_followers").order("user_id").range(a, b)),
    all((a, b) => db.from("jodi_suggestions").select("user_a").order("created_at").range(a, b)),
    all((a, b) => db.from("connections").select("from_user, to_user, status, created_at, responded_at").order("created_at").range(a, b)),
    all((a, b) => db.from("messages").select("sender_id, recipient_id, body, created_at").order("created_at").range(a, b)),
    all((a, b) => db.from("collab_posts").select("id, author_id, created_at").order("created_at").range(a, b)),
    all((a, b) => db.from("collab_interests").select("post_id, user_id, status, created_at, responded_at").order("created_at").range(a, b)),
  ]);

  const off = new Set(official.map((o) => o.user_id as string));
  const prof = new Map(profiles.map((p) => [p.user_id as string, p]));
  const followers = new Set(search.filter((r) => Number(r.max_followers ?? 0) > 0).map((r) => r.user_id as string));
  const gotJodis = new Set(jodis.map((j) => j.user_a as string));
  const sentConnect = new Set<string>();
  const connected = new Set<string>();
  for (const c of connections) {
    if (off.has(c.from_user) || off.has(c.to_user)) continue;
    sentConnect.add(c.from_user);
    if (c.status === "accepted") connected.add(c.from_user).add(c.to_user);
  }
  const chatted = new Set<string>();
  const welcomed = new Set<string>();
  const reminded = new Set<string>();
  const questions: Question[] = [];
  const lastOfficialReply = new Map<string, number>();
  for (const m of messages) {
    if (off.has(m.sender_id)) {
      if (m.body.includes(WELCOME_MARKER)) welcomed.add(m.recipient_id);
      if (m.body.includes(BASICS_MARKER)) reminded.add(m.recipient_id);
      lastOfficialReply.set(m.recipient_id, Math.max(lastOfficialReply.get(m.recipient_id) ?? 0, t(m.created_at)));
    } else if (off.has(m.recipient_id)) {
      questions.push({ from: m.sender_id, body: m.body, at: t(m.created_at), answered: false });
    } else chatted.add(m.sender_id);
  }
  for (const q of questions) q.answered = (lastOfficialReply.get(q.from) ?? 0) > q.at;
  const postAuthor = new Map(posts.map((p) => [p.id as string, p.author_id as string]));
  const collabAction = new Set<string>();
  const collabAccepted = new Set<string>();
  for (const p of posts) if (!off.has(p.author_id)) collabAction.add(p.author_id);
  for (const i of interests) {
    collabAction.add(i.user_id);
    if (i.status === "accepted") {
      collabAccepted.add(i.user_id);
      const author = postAuthor.get(i.post_id);
      if (author) collabAccepted.add(author);
    }
  }

  const members: MemberFacts[] = authUsers
    .filter((u) => !off.has(u.id))
    .map((u) => {
      const p = prof.get(u.id);
      return {
        id: u.id,
        joined: t(u.created_at),
        hasProfile: !!p,
        photo: !!p?.photo_path,
        city: !!p?.city_slug,
        niche: ((p?.niches as string[] | null) ?? []).length > 0,
        followers: followers.has(u.id),
        bio: !!(p?.bio as string | null)?.trim(),
        skills: ((p?.skills as string[] | null) ?? []).length > 0,
        gotJodis: gotJodis.has(u.id),
        sentConnect: sentConnect.has(u.id),
        connected: connected.has(u.id),
        chatted: chatted.has(u.id),
        collabAction: collabAction.has(u.id),
        collabAccepted: collabAccepted.has(u.id),
        gotWelcome: welcomed.has(u.id),
        gotBasicsReminder: reminded.has(u.id),
      };
    });
  const isMember = (id: string) => !off.has(id);
  const memberConns = connections.filter((c) => isMember(c.from_user) && isMember(c.to_user));
  const memberInterests = interests.filter((i) => isMember(i.user_id));

  return computeInsights({
    now,
    members,
    questions: questions.filter((q) => now - q.at < 30 * DAY),
    waiting: {
      connects: {
        total: memberConns.length,
        answered: memberConns.filter((c) => c.status !== "pending").length,
        waiting: memberConns.filter((c) => c.status === "pending").length,
      },
      imIns: {
        total: memberInterests.length,
        answered: memberInterests.filter((i) => i.status !== "pending").length,
        waiting: memberInterests.filter((i) => i.status === "pending").length,
      },
      connectsOld: memberConns.filter((c) => c.status === "pending" && now - t(c.created_at) > 3 * DAY).length,
      imInsOld: memberInterests.filter((i) => i.status === "pending" && now - t(i.created_at) > 3 * DAY).length,
    },
    events: {
      joins: members.map((m) => m.joined),
      connectRequests: memberConns.map((c) => t(c.created_at)),
      connectsAccepted: memberConns.filter((c) => c.status === "accepted").map((c) => t(c.responded_at ?? c.created_at)),
      memberChats: messages.filter((m) => isMember(m.sender_id) && isMember(m.recipient_id)).map((m) => t(m.created_at)),
      chatSenders: messages
        .filter((m) => isMember(m.sender_id) && isMember(m.recipient_id))
        .map((m) => ({ id: m.sender_id as string, at: t(m.created_at) })),
      collabPosts: posts.filter((p) => isMember(p.author_id)).map((p) => t(p.created_at)),
      imIns: memberInterests.map((i) => t(i.created_at)),
      imInsAccepted: memberInterests.filter((i) => i.status === "accepted").map((i) => t(i.responded_at ?? i.created_at)),
    },
  });
}
