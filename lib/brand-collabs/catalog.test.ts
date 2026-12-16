import { describe, expect, it } from "vitest";
import { BRAND_FOLLOWERS, brandCollabFacts, validateBrandCollab } from "./catalog";

describe("post a brand collab form", () => {
  const good = { requirement: "  Unboxing reels   for our new phone ", city: "mumbai", niche: "tech", followers: "10k_25k" };
  it("accepts a good form and tidies it", () => {
    const r = validateBrandCollab(good);
    expect(r.ok && r.value).toEqual({ requirement: "Unboxing reels for our new phone", city_slug: "mumbai", niche: "tech", followers: "10k_25k" });
  });
  it("treats empty or 'any' city and niche as any", () => {
    const r = validateBrandCollab({ ...good, city: "", niche: "any", followers: "" });
    expect(r.ok && r.value).toMatchObject({ city_slug: null, niche: null, followers: "any" });
  });
  it("needs a real requirement", () => {
    const r = validateBrandCollab({ ...good, requirement: "hi" });
    expect(!r.ok && Object.keys(r.errors)).toEqual(["requirement"]);
    expect(validateBrandCollab({ ...good, requirement: "x".repeat(201) }).ok).toBe(false);
  });
  it("rejects values not on the lists", () => {
    const r = validateBrandCollab({ ...good, city: "atlantis", niche: "weapons", followers: "similar" });
    expect(!r.ok && Object.keys(r.errors).sort()).toEqual(["city", "followers", "niche"]);
  });
  it("has no 'Similar to mine' for brands", () => {
    expect(BRAND_FOLLOWERS.map(([v]) => v)).not.toContain("similar");
  });
  it("shows City, Niche and Followers", () => {
    expect(brandCollabFacts({ city_slug: null, niche: "tech", followers: "any" })).toEqual([
      ["City", "Anywhere in India"],
      ["Niche", "Tech"],
      ["Followers", "Any size"],
    ]);
  });
});
