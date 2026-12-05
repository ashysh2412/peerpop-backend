import { describe, expect, it } from "vitest";
import { instagramUsername, parseFollowerCount, readProfileBits } from "./profile-bits";

function form(o: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.append(k, v);
  return f;
}

describe("profile bits in the post-collab popup", () => {
  it("reads Insta links and follower counts", () => {
    expect(instagramUsername("https://www.instagram.com/riya.eats/?hl=en")).toBe("riya.eats");
    expect(instagramUsername("@riya.eats")).toBe("riya.eats");
    expect(instagramUsername("not a link!")).toBeNull();
    expect(parseFollowerCount("12K")).toBe(12000);
    expect(parseFollowerCount("1.2L")).toBe(120000);
    expect(parseFollowerCount("lots")).toBeNull();
  });
  it("only requires what's missing", () => {
    expect(readProfileBits(form({}), [])).toEqual({ ok: true, data: { city: null, niche: null, instagram: null, followers: null } });
    const r = readProfileBits(form({ p_city: "pune" }), ["City", "Insta page"]);
    expect(!r.ok && Object.keys(r.errors).sort()).toEqual(["p_followers", "p_instagram"]);
    const ok = readProfileBits(form({ p_city: "pune", p_instagram: "instagram.com/riya", p_followers: "5K" }), ["City", "Insta page"]);
    expect(ok).toEqual({ ok: true, data: { city: "pune", niche: null, instagram: "riya", followers: 5000 } });
  });
});
