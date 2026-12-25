import { describe, expect, it } from "vitest";
import type { NewsItem } from "@/lib/news/rules";
import { firstName, shortLine, inQuietGap, pickDigest, reminderWindow, weekKey, weeklyRunNow, welcomeAllowed } from "./rules";

const H = 3_600_000;
const now = Date.parse("2026-12-28T05:15:00Z"); // Monday 10:45 AM IST

const item = (kind: NewsItem["kind"], title: string, extra: Partial<NewsItem> = {}): NewsItem => ({
  id: title,
  kind,
  title,
  summary: "",
  tag: null,
  source_name: "Source",
  url: "https://x.test",
  item_date: "2026-12-26",
  end_date: null,
  city_slug: null,
  place: null,
  published_at: "2026-12-26T00:00:00Z",
  ...extra,
});

describe("timing", () => {
  it("welcome only for a fresh sign-up", () => {
    expect(welcomeAllowed(new Date(now - H).toISOString(), now)).toBe(true);
    expect(welcomeAllowed("2026-11-01T00:00:00Z", now)).toBe(false);
  });
  it("reminder from 72 hours to day 7", () => {
    expect(reminderWindow(new Date(now - 71 * H).toISOString(), now)).toBe(false);
    expect(reminderWindow(new Date(now - 72 * H).toISOString(), now)).toBe(true);
    expect(reminderWindow(new Date(now - 7 * 24 * H).toISOString(), now)).toBe(false);
  });
  it("48-hour quiet gap", () => {
    expect(inQuietGap(new Date(now - 47 * H).toISOString(), now)).toBe(true);
    expect(inQuietGap(new Date(now - 49 * H).toISOString(), now)).toBe(false);
    expect(inQuietGap(null, now)).toBe(false);
  });
  it("one weekly campaign per India week, run Mon-Thu 10 AM IST", () => {
    expect(weekKey(now)).toBe("2026-12-28");
    expect(weekKey(now + 3 * 24 * H)).toBe("2026-12-28");
    expect(weekKey(now + 7 * 24 * H)).toBe("2027-01-04");
    expect(weeklyRunNow(now)).toBe(true);
    expect(weeklyRunNow(now + H)).toBe(false);
    expect(weeklyRunNow(now + 4 * 24 * H)).toBe(false); // Friday
  });
});

describe("firstName", () => {
  it("uses a real first name only", () => {
    expect(firstName("neha sharma")).toBe("Neha");
    expect(firstName("New creator")).toBeNull();
    expect(firstName("x")).toBeNull();
    expect(firstName(null)).toBeNull();
  });
});

describe("pickDigest", () => {
  const bundle = {
    news: [item("news", "A"), item("news", "B"), item("news", "Beauty brands go big"), item("news", "D"), item("news", "Old", { item_date: "2026-11-01" })],
    deals: [item("deal", "Deal 1"), item("deal", "Deal Pune", { city_slug: "pune" })],
    events: [item("event", "E1"), item("event", "E2"), item("event", "E3")],
  };
  it("top 3 news (relevant first), up to 3 deals and 2 events, nothing old", () => {
    const d = pickDigest(bundle, { city: "pune", niches: ["beauty"], platforms: [] }, now)!;
    expect(d.news.map((n) => n.title)).toEqual(["Beauty brands go big", "A", "B"]);
    expect(d.deals[0].title).toBe("Deal Pune");
    expect(d.events).toHaveLength(2);
  });
  it("sends nothing when there's too little", () => {
    expect(pickDigest({ news: [item("news", "A")], deals: [], events: [item("event", "E")] }, { city: null, niches: [], platforms: [] }, now)).toBeNull();
  });
});

describe("shortLine", () => {
  it("keeps only a short first sentence, never cut halfway", () => {
    expect(shortLine("A one-day conference on growing a YouTube channel.")).toBe("A one-day conference on growing a YouTube channel.");
    expect(shortLine("Myntra's programme is for nano creators. You earn about 8-12% on sales.")).toBe("Myntra's programme is for nano creators.");
    expect(shortLine("No fixed minimum, e.g. 1.5 lakh views. Then more.")).toBe("No fixed minimum, e.g. 1.5 lakh views.");
    expect(shortLine(`${"word ".repeat(30)}end. Second.`)).toBeNull();
    expect(shortLine("")).toBeNull();
  });
});
