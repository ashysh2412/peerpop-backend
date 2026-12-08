/**
 * Peerpop Coach: turns raw member facts into a short "Working / Stuck / Do this next" summary.
 * Pure (no database), so it can be tested. lib/admin/insights-data.ts gathers the facts.
 */

export type MemberFacts = {
  id: string;
  joined: number;
  hasProfile: boolean;
  photo: boolean;
  city: boolean;
  niche: boolean;
  followers: boolean;
  bio: boolean;
  skills: boolean;
  gotJodis: boolean;
  sentConnect: boolean;
  connected: boolean;
  chatted: boolean;
  collabAction: boolean;
  collabAccepted: boolean;
  gotWelcome: boolean;
  gotBasicsReminder: boolean;
};

export type Question = { from: string; body: string; at: number; answered: boolean };

export type Events = {
  joins: number[];
  connectRequests: number[];
  connectsAccepted: number[];
  memberChats: number[];
  collabPosts: number[];
  imIns: number[];
  imInsAccepted: number[];
};

export type Waiting = { connectsOld: number; imInsOld: number };

export type InsightsInput = { members: MemberFacts[]; events: Events; questions: Question[]; waiting: Waiting; now: number };

export type Step = { key: string; label: string; count: number; pctOfAll: number | null };
export type Item = { title: string; detail: string; people?: number; href?: string };
export type QuestionGroup = { key: string; label: string; count: number; unanswered: number; examples: string[] };

export type Insights = {
  members: number;
  steps: Step[];
  working: Item[];
  stuck: Item[];
  next: Item[];
  week: { label: string; thisWeek: number; lastWeek: number }[];
  questions: { total: number; unanswered: number; groups: QuestionGroup[] };
  missing: { label: string; count: number }[];
};

const DAY = 24 * 60 * 60 * 1000;

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

export const STEP_LABELS: [keyof MemberFacts | "joined", string][] = [
  ["joined", "Joined"],
  ["hasProfile", "Started a profile"],
  ["jodiReady" as keyof MemberFacts, "Ready for Jodis (niche + followers)"],
  ["gotJodis", "Got Jodi suggestions"],
  ["sentConnect", "Sent a connect request"],
  ["connected", "Connected with someone"],
  ["chatted", "Chatted with a creator"],
  ["collabAction", "Posted a collab or said \"I'm in\""],
  ["collabAccepted", "Collab accepted"],
];

function reached(m: MemberFacts, key: string) {
  if (key === "joined") return true;
  if (key === "jodiReady") return m.niche && m.followers;
  return Boolean(m[key as keyof MemberFacts]);
}

/** Members asking Peerpop things, sorted into simple groups by keywords (English + Hinglish). */
const QUESTION_GROUPS: [string, string, RegExp][] = [
  ["what_to_do", "What should I do? / How does Peerpop work?", /kya kar|kya hai|kaise|samajh|what (should|do|to|can) i|what is (this|peerpop|it)|how (does|do|to|can)|next step|guide|explain|use (this|peerpop|the app)|what now/],
  ["collab", "Finding a collab / partner", /collab|partner|jodi|together|saath/],
  ["money", "Money, brands, is it free?", /paid|pay|money|paisa|paise|earn|brand|deal|sponsor|free|charge|cost|price|fees?\b/],
  ["profile", "Profile or account help", /profile|photo|follower|login|log in|password|account|verify|otp|instagram|youtube|link|delete|update/],
  ["hello", "Hi / thanks", /^\s*(hi+|hello|hey|thanks|thank you|thank u|thx|ok|okay|nice|great|good|done|sure|yes|haan|ji|🙏|👍|❤️)\b/],
];

export function questionGroup(body: string) {
  const text = body.toLowerCase();
  for (const [key, , re] of QUESTION_GROUPS) if (re.test(text)) return key;
  return "other";
}

function groupQuestions(questions: Question[]): Insights["questions"] {
  const groups = new Map<string, QuestionGroup>();
  for (const [key, label] of [...QUESTION_GROUPS.map(([k, l]) => [k, l]), ["other", "Other"]]) groups.set(key, { key, label, count: 0, unanswered: 0, examples: [] });
  // One line per person per group, newest first, so one chatty member doesn't fill a group.
  const seen = new Set<string>();
  for (const q of [...questions].sort((a, b) => b.at - a.at)) {
    const g = groups.get(questionGroup(q.body))!;
    const k = `${g.key}:${q.from}`;
    if (seen.has(k)) continue;
    seen.add(k);
    g.count++;
    if (!q.answered) g.unanswered++;
    if (g.examples.length < 3) g.examples.push(q.body.length > 120 ? `${q.body.slice(0, 117)}…` : q.body);
  }
  const people = new Set(questions.map((q) => q.from));
  const waiting = new Set(questions.filter((q) => !q.answered).map((q) => q.from));
  return {
    total: people.size,
    unanswered: waiting.size,
    groups: [...groups.values()].filter((g) => g.count > 0).sort((a, b) => b.count - a.count),
  };
}

function weekCounts(times: number[], now: number) {
  let thisWeek = 0;
  let lastWeek = 0;
  for (const t of times) {
    if (t > now - 7 * DAY && t <= now) thisWeek++;
    else if (t > now - 14 * DAY && t <= now - 7 * DAY) lastWeek++;
  }
  return { thisWeek, lastWeek };
}

export function computeInsights({ members, events, questions, waiting, now }: InsightsInput): Insights {
  const steps: Step[] = STEP_LABELS.map(([key, label]) => {
    const count = members.filter((m) => reached(m, key)).length;
    return { key, label, count };
  }).map((s, i, all) => ({ key: s.key, label: s.label, count: s.count, pctOfAll: i === 0 ? null : pct(s.count, all[0].count) }));

  const notReady = members.filter((m) => !(m.niche && m.followers));
  const missing = [
    { label: "No profile at all", count: members.filter((m) => !m.hasProfile).length },
    { label: "Photo", count: members.filter((m) => m.hasProfile && !m.photo).length },
    { label: "City", count: members.filter((m) => m.hasProfile && !m.city).length },
    { label: "Niche", count: members.filter((m) => m.hasProfile && !m.niche).length },
    { label: "Follower count (Instagram/YouTube)", count: members.filter((m) => m.hasProfile && !m.followers).length },
    { label: "Bio", count: members.filter((m) => m.hasProfile && !m.bio).length },
  ];

  const week = [
    ["New members", events.joins],
    ["Connect requests", events.connectRequests],
    ["Connections made", events.connectsAccepted],
    ["Chats between members", events.memberChats],
    ["Collab posts", events.collabPosts],
    ["\"I'm in\" requests", events.imIns],
    ["\"I'm in\" accepted", events.imInsAccepted],
  ].map(([label, times]) => ({ label: label as string, ...weekCounts(times as number[], now) }));

  const q = groupQuestions(questions);

  // ---- Stuck: the two biggest drops between steps, in plain words.
  const drops = steps
    .slice(1)
    .map((s, i) => ({ from: steps[i], to: s, lost: steps[i].count - s.count }))
    .filter((d) => d.lost > 0)
    .sort((a, b) => b.lost - a.lost);
  const stuck: Item[] = drops.slice(0, 2).map((d) => ({
    title: `${d.lost} stop at "${d.to.label}"`,
    detail: `${d.from.count} ${d.from.label.toLowerCase()}, but only ${d.to.count} (${pct(d.to.count, d.from.count)}%) got to the next step.${whyText(d.to.key, members, notReady)}`,
    people: d.lost,
  }));
  for (const w of week) {
    if (w.lastWeek >= 3 && w.thisWeek < w.lastWeek * 0.7) stuck.push({ title: `${w.label} went down`, detail: `${w.thisWeek} this week, ${w.lastWeek} last week.` });
    else if (w.thisWeek === 0 && w.lastWeek === 0 && w.label !== "New members") stuck.push({ title: `No ${w.label.toLowerCase()} in 2 weeks`, detail: "Nothing happened here in the last 14 days." });
  }

  // ---- Working: automatic nudges with a result, and numbers that went up.
  const working: Item[] = [];
  const welcomed = members.filter((m) => m.gotWelcome && now - m.joined > 3 * DAY);
  if (welcomed.length) {
    const done = welcomed.filter((m) => m.niche && m.city).length;
    working.push({ title: `Welcome chat: ${pct(done, welcomed.length)}% then added city + niche`, detail: `${done} of ${welcomed.length} members who got the welcome chat (3+ days ago).`, people: done });
  }
  const reminded = members.filter((m) => m.gotBasicsReminder);
  if (reminded.length) {
    const done = reminded.filter((m) => m.niche && m.city).length;
    working.push({ title: `City/niche reminder: ${pct(done, reminded.length)}% filled it in`, detail: `${done} of ${reminded.length} members who got the reminder now have both.`, people: done });
  }
  const jodied = members.filter((m) => m.gotJodis);
  if (jodied.length) {
    const said = jodied.filter((m) => m.sentConnect).length;
    working.push({ title: `Auto Jodi: ${pct(said, jodied.length)}% sent a connect request`, detail: `${said} of ${jodied.length} members who got Jodis have sent at least one request.`, people: said });
  }
  for (const w of week) if (w.thisWeek > w.lastWeek && w.thisWeek > 0) working.push({ title: `${w.label} up`, detail: `${w.thisWeek} this week, ${w.lastWeek} last week.` });

  // ---- Do this next: rules, biggest group of people first. Unanswered questions always come first.
  const next: Item[] = [];
  if (q.unanswered > 0) {
    next.push({ title: `Reply to ${q.unanswered} member${q.unanswered === 1 ? "" : "s"} waiting in the Peerpop chat`, detail: "They wrote to the Peerpop account and got no reply yet. Log in as the Peerpop account and open Messages.", people: q.unanswered, href: "/messages" });
  }
  const rules: Item[] = [];
  const whatToDo = q.groups.find((g) => g.key === "what_to_do")?.count ?? 0;
  if (whatToDo >= 2) {
    rules.push({ title: `${whatToDo} members asked "what should I do?"`, detail: "Show every member one clear next step on Home (the \"Your next step\" card from the plan).", people: whatToDo * 3 });
  }
  const blank = members.filter((m) => !m.niche || !m.followers).length;
  if (blank > members.length * 0.4) {
    rules.push({ title: `${blank} members can't get Jodis yet`, detail: "They are missing niche or follower count. A 30-second setup right after login (photo, city, niche, followers) would fix the biggest leak.", people: blank });
  }
  const jodiNoHi = members.filter((m) => m.gotJodis && !m.sentConnect).length;
  if (jodiNoHi >= 5) rules.push({ title: `${jodiNoHi} got Jodis but never said hi`, detail: "A one-time follow-up chat 3 days after their Jodi list, with a one-tap \"Say hi\".", people: jodiNoHi });
  if (waiting.connectsOld >= 3) rules.push({ title: `${waiting.connectsOld} connect requests waiting 3+ days`, detail: "Remind the people who haven't accepted yet (one short chat each).", people: waiting.connectsOld });
  if (waiting.imInsOld >= 3) rules.push({ title: `${waiting.imInsOld} "I'm in" requests waiting 3+ days`, detail: "Poster email reminder is on. If it stays high, nudge the posters directly.", people: waiting.imInsOld });
  const connectedNoChat = members.filter((m) => m.connected && !m.chatted).length;
  if (connectedNoChat >= 5) rules.push({ title: `${connectedNoChat} connected but never chatted`, detail: "Give them a ready first message, e.g. \"Ek reel saath mein? Idea: …\".", people: connectedNoChat });
  const collabs = members.filter((m) => m.collabAction).length;
  if (collabs < members.length * 0.1) rules.push({ title: `Only ${collabs} members ever posted or joined a collab`, detail: "Post 2-3 simple Peerpop collabs each week in the biggest niches, so there is always something to say \"I'm in\" to.", people: members.length - collabs });
  next.push(...rules.sort((a, b) => (b.people ?? 0) - (a.people ?? 0)));

  return { members: members.length, steps, working: working.slice(0, 5), stuck: stuck.slice(0, 4), next: next.slice(0, 4), week, questions: q, missing };
}

function whyText(stepKey: string, members: MemberFacts[], notReady: MemberFacts[]) {
  if (stepKey === "hasProfile") return " They signed up but never filled a profile.";
  if (stepKey === "jodiReady") {
    const niche = notReady.filter((m) => m.hasProfile && !m.niche).length;
    const followers = notReady.filter((m) => m.hasProfile && !m.followers).length;
    return ` Missing niche: ${niche}. Missing follower count: ${followers}.`;
  }
  if (stepKey === "sentConnect") return " They got Jodis but didn't press Connect.";
  if (stepKey === "chatted") return " Connected, but nobody sent the first message.";
  if (stepKey === "collabAction") return " They haven't posted a collab or said \"I'm in\".";
  if (stepKey === "collabAccepted") return " \"I'm in\" requests are waiting for the poster.";
  void members;
  return "";
}
