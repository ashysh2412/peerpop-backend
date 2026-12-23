import { describe, expect, it } from "vitest";
import { BRAND_FOLLOWERS, brandCollabFacts, validateBrandCollab } from "./catalog";

describe("post a brand collab form", () => {
  const good = { requirement: "  Unboxing reels   for our new phone ", city: "mumbai", niche: "tech", followers: "10k_25k", pay_type: "paid", pay_amount: "₹5,000 per reel" };
  it("accepts a good form and tidies it", () => {
    const r = validateBrandCollab(good);
    expect(r.ok && r.value).toEqual({ requirement: "Unboxing reels for our new phone", city_slug: "mumbai", niche: "tech", followers: "10k_25k", pay_type: "paid", pay_amount: "₹5,000 per reel" });
  });
  it("needs a compensation type on new brand deals", () => {
    const r = validateBrandCollab({ ...good, pay_type: "", pay_amount: "" });
    expect(!r.ok && Object.keys(r.errors)).toEqual(["pay_type"]);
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
  it("shows Compensation, City, Niche and Followers, without guessing pay on old deals", () => {
    expect(brandCollabFacts({ city_slug: null, niche: "tech", followers: "any" })).toEqual([
      ["Compensation", "Compensation not specified"],
      ["City", "Anywhere in India"],
      ["Niche", "Tech"],
      ["Followers", "Any size"],
    ]);
  });
});
