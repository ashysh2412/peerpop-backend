import { describe, expect, it } from "vitest";
import { basicsReminderRecipients } from "./basics-reminder-plan";

const DAY = 24 * 3600 * 1000;
const now = Date.parse("2026-12-03T14:00:00Z");
const ago = (d: number) => new Date(now - d * DAY).toISOString();
const people = [
  { id: "o", name: "Peerpop", handle: "peerpop", gaps: [], joined: ago(60) },
  { id: "a", name: "Asha", handle: "asha", gaps: ["City"], joined: ago(5) },
  { id: "b", name: "Bo", handle: "bo", gaps: ["Niches"], joined: ago(1) },
  { id: "c", name: "Cy", handle: "cy", gaps: ["Photo"], joined: ago(20) },
  { id: "d", name: "Dev", handle: "dev", gaps: ["City", "Niches"], joined: ago(30) },
  { id: "e", name: "Eva", handle: null, gaps: ["Profile"], joined: ago(30) },
];
const ids = (r: { id: string }[]) => r.map((p) => p.id);

describe("basicsReminderRecipients", () => {
  it("only members missing city or niche, joined 3+ days ago, with a profile", () => {
    expect(ids(basicsReminderRecipients(people, "o", new Set(), [], now))).toEqual(["a", "d"]);
  });
  it("once means never again after the first one", () => {
    expect(ids(basicsReminderRecipients(people, "o", new Set(), [{ to: "d", at: ago(20) }], now))).toEqual(["a"]);
  });
  it("twice: second one from day 10, at least 7 days after the first", () => {
    const sent = [
      { to: "a", at: ago(2) },
      { to: "d", at: ago(8) },
    ];
    expect(ids(basicsReminderRecipients(people, "o", new Set(), sent, now, [3, 10]))).toEqual(["d"]);
    expect(ids(basicsReminderRecipients(people, "o", new Set(), [...sent, { to: "d", at: ago(1) }], now, [3, 10]))).toEqual([]);
  });
  it("skips people who blocked Peerpop", () => {
    expect(ids(basicsReminderRecipients(people, "o", new Set(["a"]), [], now))).toEqual(["d"]);
  });
});

describe("marker", () => {
  it("the city and niche message carries the marker we look for", async () => {
    const { BASICS_TEXT } = await import("./broadcast");
    const { BASICS_MARKER } = await import("./basics-reminder-plan");
    expect(BASICS_TEXT).toContain(BASICS_MARKER);
  });
});
