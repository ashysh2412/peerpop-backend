import { describe, expect, it } from "vitest";
import { type Candidate, rankPeople, reasonsFor } from "./reasons";

const now = Date.parse("2026-12-23T12:00:00Z");
const base: Candidate = { user_id: "a", handle: "a", display_name: "A", photo_path: null, city_slug: null, niches: [], skills: [], languages: [], created_at: "2026-11-01T00:00:00Z", active_week: false };
const me = { city_slug: "pune", niches: ["food"], skills: ["content_creator"], languages: ["marathi", "hindi"] };

describe("People You Should Know", () => {
  it("gives every true reason, strongest first", () => {
    const r = reasonsFor({ ...base, city_slug: "pune", niches: ["food"], skills: ["editor"], languages: ["marathi"], active_week: true }, me, 3, now);
    expect(r.map((x) => x.text)).toEqual(["3 mutual connections", "Based in your city", "Works in your industry", "Complementary skill: Editor", "Speaks Marathi", "Active this week"]);
  });
  it("ignores Hindi and English as a shared language", () => {
    expect(reasonsFor({ ...base, languages: ["hindi"] }, me, 0, now)).toEqual([]);
  });
  it("doesn't call a skill complementary when my profile is empty", () => {
    const empty = { city_slug: null, niches: [], skills: [], languages: [] };
    expect(reasonsFor({ ...base, skills: ["editor"] }, empty, 0, now)).toEqual([]);
  });
  it("never suggests empty profiles or people with no reason, and ignores followers", () => {
    const people = rankPeople(
      [
        { ...base, user_id: "empty", city_slug: "pune" },
        { ...base, user_id: "noreason", niches: ["tech"] },
        { ...base, user_id: "city", city_slug: "pune", niches: ["tech"] },
        { ...base, user_id: "both", city_slug: "pune", niches: ["food"] },
      ],
      me,
      {},
      now,
    );
    expect(people.map((p) => p.user_id)).toEqual(["both", "city"]);
  });
  it("marks new members who haven't done anything yet", () => {
    expect(reasonsFor({ ...base, created_at: "2026-12-21T00:00:00Z" }, me, 0, now).map((r) => r.kind)).toEqual(["new"]);
  });
});

import { freshFirst } from "./reasons";

describe("freshFirst", () => {
  const p = (id: string) => ({ user_id: id });
  it("moves people already shown this session to the back, without dropping anyone", () => {
    expect(freshFirst([p("a"), p("b"), p("c")], new Set(["a"]), 3).map((x) => x.user_id)).toEqual(["b", "c", "a"]);
    expect(freshFirst([p("a"), p("b")], new Set(["a", "b"]), 1).map((x) => x.user_id)).toEqual(["a"]);
  });
});
