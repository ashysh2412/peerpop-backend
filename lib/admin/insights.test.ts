import { describe, expect, it } from "vitest";
import { computeInsights, questionGroup, type MemberFacts } from "./insights";

const NOW = Date.parse("2026-12-05T12:00:00Z");
const DAY = 86_400_000;

function member(id: string, over: Partial<MemberFacts> = {}): MemberFacts {
  return {
    id, joined: NOW - 10 * DAY, hasProfile: true, photo: false, city: false, niche: false, followers: false, bio: false, skills: false,
    gotJodis: false, sentConnect: false, connected: false, chatted: false, collabAction: false, collabAccepted: false, gotWelcome: false, gotBasicsReminder: false,
    ...over,
  };
}
const noEvents = { joins: [], connectRequests: [], connectsAccepted: [], memberChats: [], collabPosts: [], imIns: [], imInsAccepted: [] };

describe("question groups", () => {
  it("understands Hinglish and English 'what do I do'", () => {
    expect(questionGroup("Sir ab kya karna hai?")).toBe("what_to_do");
    expect(questionGroup("How does this work")).toBe("what_to_do");
    expect(questionGroup("Is it free?")).toBe("money");
    expect(questionGroup("I want a collab partner")).toBe("collab");
    expect(questionGroup("Thank you")).toBe("hello");
    expect(questionGroup("🌸")).toBe("other");
  });
});

describe("insights", () => {
  const members = [
    ...Array.from({ length: 8 }, (_, i) => member(`blank${i}`, { gotWelcome: true })),
    member("a", { niche: true, followers: true, city: true, gotJodis: true, gotWelcome: true }),
    member("b", { niche: true, followers: true, city: true, gotJodis: true, sentConnect: true, connected: true }),
  ];
  const out = computeInsights({
    now: NOW,
    members,
    events: { ...noEvents, joins: [NOW - DAY, NOW - 2 * DAY, NOW - 9 * DAY] },
    questions: [
      { from: "blank1", body: "kya karna hai yaha?", at: NOW - DAY, answered: false },
      { from: "blank2", body: "What should I do now", at: NOW - DAY, answered: true },
      { from: "blank2", body: "what to do", at: NOW - 2 * DAY, answered: true },
    ],
    waiting: { connectsOld: 0, imInsOld: 0 },
  });

  it("counts each step on the road to a collab", () => {
    expect(out.steps.map((s) => s.count)).toEqual([10, 10, 2, 2, 1, 1, 0, 0, 0]);
  });
  it("names the biggest drop as stuck, with why", () => {
    expect(out.stuck[0].title).toContain("8 stop");
    expect(out.stuck[0].detail).toContain("Missing niche: 8");
  });
  it("puts unanswered Peerpop chats first in Do this next", () => {
    expect(out.next[0].title).toBe("Reply to 1 member waiting in the Peerpop chat");
    expect(out.next.some((n) => n.title.includes('asked "what should I do?"'))).toBe(true);
  });
  it("counts one question per person per group", () => {
    expect(out.questions.groups[0]).toMatchObject({ key: "what_to_do", count: 2, unanswered: 1 });
  });
  it("reports whether the welcome chat worked", () => {
    expect(out.working[0].title).toContain("Welcome chat: 11%");
  });
  it("compares this week with last week", () => {
    expect(out.week[0]).toEqual({ label: "New members", thisWeek: 2, lastWeek: 1 });
  });
});
