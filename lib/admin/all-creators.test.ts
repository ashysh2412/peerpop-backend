import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => null }));
import { type AdminCreator, filterCreators } from "./all-creators";

const base: AdminCreator = {
  id: "a", handle: "a", name: "Asha", photo: null, bio: "Food reels", city: "pune", skills: ["video_editing"], niches: ["food"],
  isPrivate: false, listed: true, joined: "2026-12-01", followers: 100, instagram: "x", youtube: null, videos: 0, gaps: ["Videos"], basics: true,
};
const f = { q: "", skill: "", niche: "", city: "", profile: "", list: "", sort: "" };

describe("filterCreators", () => {
  const rows = [
    base,
    { ...base, id: "b", handle: "b", name: "Bina", followers: 5000, isPrivate: true, basics: false, city: null, joined: "2026-12-10" },
    { ...base, id: "c", handle: "c", name: "Chetan", followers: null, gaps: [], niches: ["tech"] },
  ];
  it("sorts by followers, private ones included", () => {
    expect(filterCreators(rows, f, new Set()).map((r) => r.id)).toEqual(["b", "a", "c"]);
  });
  it("filters by niche, profile state and shortlist", () => {
    expect(filterCreators(rows, { ...f, niche: "tech" }, new Set()).map((r) => r.id)).toEqual(["c"]);
    expect(filterCreators(rows, { ...f, profile: "complete" }, new Set()).map((r) => r.id)).toEqual(["c"]);
    expect(filterCreators(rows, { ...f, profile: "private" }, new Set()).map((r) => r.id)).toEqual(["b"]);
    expect(filterCreators(rows, { ...f, list: "shortlist" }, new Set(["a"])).map((r) => r.id)).toEqual(["a"]);
    expect(filterCreators(rows, { ...f, q: "food", sort: "new" }, new Set()).map((r) => r.id)).toEqual(["b", "a", "c"]);
  });
});
