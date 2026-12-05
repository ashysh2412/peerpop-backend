import { describe, expect, it } from "vitest";
import { validateCollab } from "./validate";

function form(fields: Record<string, string | string[]>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) for (const x of [v].flat()) f.append(k, x);
  return f;
}

const good = {
  title: "Marathi anchor for a food series",
  description: "Shooting 4 episodes around Pune.",
  city_slug: "pune",
  roles_needed: ["anchor"],
  niches: ["food"],
};

describe("validateCollab", () => {
  it("accepts a complete post", () => {
    const r = validateCollab(form({ ...good, shoot_date: "2026-11-01" }), "2026-10-20");
    expect(r.ok && r.data).toMatchObject({ city_slug: "pune", roles_needed: ["anchor"], shoot_date: "2026-11-01" });
  });

  it("needs a title, a description and a role", () => {
    const r = validateCollab(form({ title: "Hey" }), "2026-10-20");
    expect(!r.ok && Object.keys(r.errors).sort()).toEqual(["description", "roles_needed", "title"]);
  });

  it("drops unknown chips and rejects unknown cities", () => {
    const r = validateCollab(form({ ...good, niches: ["food", "nope"], city_slug: "atlantis" }), "2026-10-20");
    expect(!r.ok && r.errors.city_slug).toBeTruthy();
    const ok = validateCollab(form({ ...good, niches: ["food", "nope"] }), "2026-10-20");
    expect(ok.ok && ok.data.niches).toEqual(["food"]);
  });

  it("rejects past or malformed shoot dates", () => {
    expect(validateCollab(form({ ...good, shoot_date: "2026-10-01" }), "2026-10-20").ok).toBe(false);
    expect(validateCollab(form({ ...good, shoot_date: "soon" }), "2026-10-20").ok).toBe(false);
  });
});

describe("structured collab (tick boxes)", () => {
  const ticks = { collab_type: "ig_collab", platform: "instagram", niches: ["food", "travel"], partner_size: "similar", where: "online", timing: "this_month" };

  it("writes the title and keeps the one-line idea", () => {
    const r = validateCollab(form({ ...ticks, description: "  Street food reel,   Pune vs Indore " }), "2026-12-05");
    expect(r.ok && r.data).toMatchObject({
      title: "Looking for a Food or Travel creator for one Collab reel",
      description: "Street food reel, Pune vs Indore",
      city_slug: null,
      roles_needed: ["content_creator"],
      collab_type: "ig_collab",
      platform: "instagram",
      partner_size: "similar",
      timing: "this_month",
    });
  });

  it("needs every tick, but not the idea", () => {
    const r = validateCollab(form({ collab_type: "shoutout_swap" }), "2026-12-05");
    expect(!r.ok && Object.keys(r.errors).sort()).toEqual(["niches", "partner_size", "platform", "timing"]);
  });

  it("a helper needs a role instead of a niche and size", () => {
    const r = validateCollab(form({ collab_type: "helper", platform: "youtube", roles_needed: ["editor"], niches: ["tech"], where: "city", city_slug: "pune", timing: "flexible" }), "2026-12-05");
    expect(r.ok && r.data).toMatchObject({ title: "Looking for an editor for my Tech content", roles_needed: ["editor"], city_slug: "pune", partner_size: "any" });
    expect(validateCollab(form({ collab_type: "helper", platform: "youtube", where: "online", timing: "flexible" }), "2026-12-05").ok).toBe(false);
  });

  it("rejects unknown values and more than 3 niches", () => {
    expect(validateCollab(form({ ...ticks, collab_type: "nope" }), "2026-12-05").ok).toBe(false);
    expect(validateCollab(form({ ...ticks, niches: ["food", "travel", "tech", "music"] }), "2026-12-05").ok).toBe(false);
    expect(validateCollab(form({ ...ticks, where: "city", city_slug: "atlantis" }), "2026-12-05").ok).toBe(false);
  });
});
