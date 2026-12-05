import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { collabGaps } from "./ready";

describe("collabGaps", () => {
  it("lists what's missing in order", () => {
    expect(collabGaps(null)).toEqual(["Photo", "City", "Niche", "Followers"]);
    expect(collabGaps({ photo_path: "x", city_slug: null, niches: [], followers: 0 })).toEqual(["City", "Niche", "Followers"]);
    expect(collabGaps({ photo_path: "x", city_slug: "pune", niches: ["food"], followers: 1200 })).toEqual([]);
  });
});
