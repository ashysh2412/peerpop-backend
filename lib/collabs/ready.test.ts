import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/profile/data", () => ({}));
import { collabGaps, hasProvenPage } from "./ready";

describe("collabGaps", () => {
  it("lists what's missing in order", () => {
    expect(collabGaps(null)).toEqual(["Photo", "City", "Niche", "Insta page"]);
    expect(collabGaps({ photo_path: "x", city_slug: null, niches: [], page: false })).toEqual(["City", "Niche", "Insta page"]);
    expect(collabGaps({ photo_path: "x", city_slug: "pune", niches: ["food"], page: true })).toEqual([]);
  });
});

describe("hasProvenPage", () => {
  it("needs a linked Instagram or YouTube page with followers", () => {
    expect(hasProvenPage([])).toBe(false);
    expect(hasProvenPage([{ platform: "instagram", source: "self", self_followers: 0 }])).toBe(false);
    expect(hasProvenPage([{ platform: "instagram", source: "self", self_followers: 1200 }])).toBe(true);
    expect(hasProvenPage([{ platform: "youtube", source: "verified", stats: { followers: 5000 } }])).toBe(true);
  });
});
