import { describe, expect, it } from "vitest";
import { isWednesdayIST, pickSuggestions, type SuggestPool } from "./suggest";

const c = (id: string, o: Partial<SuggestPool> = {}): SuggestPool => ({
  user_id: id,
  kind: null,
  city: null,
  platform: "instagram",
  followers: 1000,
  verified: false,
  shortlisted: false,
  featuredBefore: false,
  featuredRecently: false,
  ...o,
});

describe("weekly spotlight suggestions", () => {
  it("puts shortlist, then verified, then biggest first, and skips recent ones", () => {
    const got = pickSuggestions([
      c("big-typed", { followers: 900000 }),
      c("verified", { followers: 5000, verified: true }),
      c("short", { followers: 100, shortlisted: true }),
      c("recent", { followers: 1e6, verified: true, featuredBefore: true, featuredRecently: true }),
      c("small", { followers: 50 }),
    ]);
    expect(got.map((x) => x.user_id)).toEqual(["short", "verified", "big-typed", "small"]);
  });
  it("prefers never-featured and different crafts and cities, but still fills four", () => {
    const got = pickSuggestions([
      c("old", { followers: 1e6, verified: true, featuredBefore: true }),
      c("a", { followers: 9000, kind: "Editor", city: "delhi" }),
      c("b", { followers: 8000, kind: "Editor", city: "pune" }),
      c("d", { followers: 7000, kind: "Actor", city: "delhi" }),
      c("e", { followers: 6000, kind: "Dancer", city: "mumbai" }),
    ]);
    expect(got.map((x) => x.user_id)).toEqual(["a", "e", "b", "d"]);
  });
  it("drops creators with no count", () => {
    expect(pickSuggestions([c("zero", { followers: 0 })])).toEqual([]);
  });
  it("knows Wednesday in India", () => {
    expect(isWednesdayIST(Date.parse("2026-12-30T06:00:00Z"))).toBe(true);
    expect(isWednesdayIST(Date.parse("2026-12-29T19:00:00Z"))).toBe(true); // 12:30 AM Wed IST
    expect(isWednesdayIST(Date.parse("2026-12-31T06:00:00Z"))).toBe(false);
  });
});
