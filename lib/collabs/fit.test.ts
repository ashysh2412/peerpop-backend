import { describe, expect, it } from "vitest";
import { fitsCollab, type FitMember, type FitPost } from "./fit";

const post: FitPost = { author_id: "a", collab_type: "ig_collab", city_slug: null, niches: ["food"], roles_needed: [], partner_size: "any" };
const me: FitMember = { user_id: "m", city_slug: "pune", niches: ["food", "travel"], skills: [], followers: 4000 };

describe("fitsCollab", () => {
  it("matches niche, any city, any size", () => expect(fitsCollab(post, me, null)).toBe(true));
  it("never matches your own or old free-text posts", () => {
    expect(fitsCollab({ ...post, author_id: "m" }, me, null)).toBe(false);
    expect(fitsCollab({ ...post, collab_type: null }, me, null)).toBe(false);
  });
  it("needs the same city when one is chosen", () => {
    expect(fitsCollab({ ...post, city_slug: "pune" }, me, null)).toBe(true);
    expect(fitsCollab({ ...post, city_slug: "delhi" }, me, null)).toBe(false);
  });
  it("needs a shared niche, and a niche at all", () => {
    expect(fitsCollab({ ...post, niches: ["beauty"] }, me, null)).toBe(false);
    expect(fitsCollab(post, { ...me, niches: [] }, null)).toBe(false);
  });
  it("checks follower bands", () => {
    expect(fitsCollab({ ...post, partner_size: "1k_5k" }, me, null)).toBe(true);
    expect(fitsCollab({ ...post, partner_size: "5k_10k" }, me, null)).toBe(false);
    expect(fitsCollab({ ...post, partner_size: "1k_5k" }, { ...me, followers: null }, null)).toBe(false);
  });
  it("similar = within 3x of the poster", () => {
    expect(fitsCollab({ ...post, partner_size: "similar" }, me, 10000)).toBe(true);
    expect(fitsCollab({ ...post, partner_size: "similar" }, me, 20000)).toBe(false);
  });
  it("helpers match on skill", () => {
    const h = { ...post, collab_type: "helper", roles_needed: ["video_editor"] };
    expect(fitsCollab(h, { ...me, skills: ["video_editor"] }, null)).toBe(true);
    expect(fitsCollab(h, me, null)).toBe(false);
  });
});
