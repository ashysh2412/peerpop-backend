import { describe, expect, it } from "vitest";
import { rankByRelevance } from "./relevance";

const now = Date.parse("2026-12-23T12:00:00Z");
const base = { handle: "x", display_name: "X", photo_path: "p.jpg", city_slug: null, niches: [] as string[], created_at: "2026-10-01T00:00:00Z" };

describe("rankByRelevance", () => {
  it("puts same city and category above a bigger follower count", () => {
    const me = { city_slug: "pune", niches: ["food"], skills: [], languages: [] };
    const big = { ...base, user_id: "big", max_followers: 500_000 };
    const near = { ...base, user_id: "near", city_slug: "pune", niches: ["food"], max_followers: 2_000 };
    expect(rankByRelevance([big, near], me, now).map((r) => r.user_id)).toEqual(["near", "big"]);
  });
  it("uses followers only to break ties", () => {
    const me = { city_slug: null, niches: [], skills: [], languages: [] };
    const a = { ...base, user_id: "a", max_followers: 10 };
    const b = { ...base, user_id: "b", max_followers: 99 };
    expect(rankByRelevance([a, b], me, now).map((r) => r.user_id)).toEqual(["b", "a"]);
  });
  it("counts recent activity and complementary skills", () => {
    const me = { city_slug: null, niches: ["fashion"], skills: [], languages: [] };
    const quiet = { ...base, user_id: "quiet", max_followers: 50_000 };
    const editor = { ...base, user_id: "editor", skills: ["editor"], active_week: true, max_followers: 100 };
    expect(rankByRelevance([quiet, editor], me, now)[0].user_id).toBe("editor");
  });
});
