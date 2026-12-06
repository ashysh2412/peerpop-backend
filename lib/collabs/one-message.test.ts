import { describe, expect, it } from "vitest";
import { planOneMessage } from "./one-message";

const now = Date.parse("2026-12-06T14:00:00Z");
const p = (id: string, joined = "2026-12-06T05:00:00Z", handle: string | null = id) => ({ id, name: id, handle, joined });

describe("planOneMessage", () => {
  it("welcomes never-messaged members, complete profile or not", () => {
    const r = planOneMessage([p("a"), p("b")], "off", new Set(), new Set(), new Set(), now);
    expect(r.welcome.map((x) => x.id)).toEqual(["a", "b"]);
    expect(r.ask).toEqual([]);
  });
  it("asks members who got an old welcome but never the collab question", () => {
    const r = planOneMessage([p("a")], "off", new Set(), new Set(["a"]), new Set(), now);
    expect(r.ask.map((x) => x.id)).toEqual(["a"]);
    expect(r.welcome).toEqual([]);
  });
  it("never sends twice, skips official, blocked, no handle and very new sign-ups", () => {
    const people = [p("asked"), p("off"), p("blk"), p("nohandle", undefined, null), p("fresh", "2026-12-06T13:30:00Z")];
    const r = planOneMessage(people, "off", new Set(["blk"]), new Set(["asked"]), new Set(["asked"]), now);
    expect(r.welcome).toEqual([]);
    expect(r.ask).toEqual([]);
  });
});
