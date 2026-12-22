import { describe, expect, it } from "vitest";
import { missingBasics, parseSocialId, readBasics } from "./basics";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

describe("missingBasics", () => {
  it("asks for all three on an empty profile", () => {
    expect(missingBasics({ city_slug: null, niches: [] }, [])).toEqual(["link", "category", "city"]);
  });
  it("asks for nothing when all three are there", () => {
    expect(missingBasics({ city_slug: "pune", niches: ["comedy"] }, [{ platform: "youtube", url: "https://www.youtube.com/@x" }])).toEqual([]);
  });
  it("counts an Instagram handle without a link, but not an empty row", () => {
    expect(missingBasics({ city_slug: "pune", niches: ["comedy"] }, [{ platform: "instagram", handle: "@riya", url: null }])).toEqual([]);
    expect(missingBasics({ city_slug: "pune", niches: ["comedy"] }, [{ platform: "instagram", handle: " ", url: "" }])).toEqual(["link"]);
  });
  it("handles a null niches list", () => {
    expect(missingBasics({ city_slug: "pune", niches: null }, [{ platform: "instagram", handle: "@a" }])).toEqual(["category"]);
  });
});

describe("parseSocialId", () => {
  it("reads Instagram usernames and links", () => {
    expect(parseSocialId("@riya.eats")).toEqual({ platform: "instagram", username: "riya.eats" });
    expect(parseSocialId("https://www.instagram.com/riya.eats/?hl=en")).toEqual({ platform: "instagram", username: "riya.eats" });
    expect(parseSocialId("riya_eats")).toEqual({ platform: "instagram", username: "riya_eats" });
  });
  it("reads YouTube channel links", () => {
    expect(parseSocialId("youtube.com/@uv777")).toEqual({ platform: "youtube", url: "https://www.youtube.com/@uv777" });
    expect(parseSocialId("https://m.youtube.com/channel/UC1234567890/")).toEqual({ platform: "youtube", url: "https://www.youtube.com/channel/UC1234567890" });
  });
  it("rejects video links and junk", () => {
    expect(parseSocialId("https://youtu.be/abc")).toHaveProperty("error");
    expect(parseSocialId("https://www.youtube.com/watch?v=abc")).toHaveProperty("error");
    expect(parseSocialId("my name with spaces")).toHaveProperty("error");
    expect(parseSocialId("")).toHaveProperty("error");
  });
});

describe("readBasics", () => {
  it("reads only the missing fields", () => {
    const r = readBasics(form({ link: "@riya", category: "comedy", city: "pune" }), ["city"]);
    expect(r).toEqual({ ok: true, data: { link: null, followers: null, category: null, city: "pune" } });
  });
  it("saves what was filled and leaves the rest", () => {
    const r = readBasics(form({ link: "@riya", followers: "12K", category: "", city: "" }), ["link", "category", "city"]);
    expect(r).toEqual({ ok: true, data: { link: { platform: "instagram", username: "riya" }, followers: 12000, category: null, city: null } });
  });
  it("needs followers with a new Instagram", () => {
    expect(readBasics(form({ link: "@riya" }), ["link"])).toEqual({ ok: false, errors: { followers: expect.any(String) } });
    expect(readBasics(form({ link: "@riya", followers: "lots" }), ["link"])).toEqual({ ok: false, errors: { followers: expect.any(String) } });
  });
  it("doesn't ask followers for YouTube", () => {
    const r = readBasics(form({ link: "youtube.com/@riya" }), ["link"]);
    expect(r).toEqual({ ok: true, data: { link: { platform: "youtube", url: "https://www.youtube.com/@riya" }, followers: null, category: null, city: null } });
  });
  it("needs at least one detail", () => {
    expect(readBasics(form({}), ["link", "city"])).toEqual({ ok: false, errors: { form: expect.any(String) } });
  });
  it("rejects unknown cities and categories", () => {
    const r = readBasics(form({ category: "nope", city: "atlantis" }), ["category", "city"]);
    expect(r.ok).toBe(false);
  });
});
