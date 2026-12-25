import { describe, expect, it } from "vitest";
import { type NewsItem, countNew, dateRange, indiaToday, isCurrent, isNew, sortEvents, sortNewest } from "./rules";

const now = Date.parse("2026-12-23T12:00:00Z");
const item = (over: Partial<NewsItem>): NewsItem => ({
  id: "x", kind: "news", title: "t", summary: "", tag: null, source_name: "s", url: "https://a", item_date: null,
  end_date: null, city_slug: null, place: null, published_at: "2026-12-23T00:00:00Z", ...over,
});

describe("creator news rules", () => {
  it("uses the Indian date", () => {
    expect(indiaToday(Date.parse("2026-12-23T19:00:00Z"))).toBe("2026-12-24");
  });
  it("drops past events and keeps today's", () => {
    expect(isCurrent(item({ kind: "event", item_date: "2026-12-22" }), now, 14)).toBe(false);
    expect(isCurrent(item({ kind: "event", item_date: "2026-12-20", end_date: "2026-12-23" }), now, 14)).toBe(true);
  });
  it("ages news by its date", () => {
    expect(isCurrent(item({ item_date: "2026-12-01" }), now, 14)).toBe(false);
    expect(isCurrent(item({ item_date: "2026-12-11" }), now, 14)).toBe(true);
  });
  it("closes deals on their last day, or 14 days after posting", () => {
    expect(isCurrent(item({ kind: "deal", end_date: "2026-12-22" }), now, 14)).toBe(false);
    expect(isCurrent(item({ kind: "deal", item_date: "2026-12-05" }), now, 14)).toBe(false);
    expect(isCurrent(item({ kind: "deal", item_date: "2026-12-15" }), now, 14)).toBe(true);
  });
  it("puts the member's city first, then online, then soonest", () => {
    const list = sortEvents(
      [item({ id: "a", kind: "event", item_date: "2027-01-05", city_slug: "mumbai" }), item({ id: "b", kind: "event", item_date: "2027-01-20", place: "Online" }), item({ id: "c", kind: "event", item_date: "2027-01-30", city_slug: "pune" })],
      "pune",
    );
    expect(list.map((e) => e.id)).toEqual(["c", "b", "a"]);
  });
  it("counts new items since last visit", () => {
    const items = [item({ published_at: "2026-12-23T10:00:00Z" }), item({ published_at: "2026-12-10T10:00:00Z" }), item({ kind: "event", published_at: "2026-12-23T10:00:00Z" })];
    expect(countNew(items, "2026-12-22T00:00:00Z", now)).toBe(1);
    expect(countNew(items, undefined, now)).toBe(1);
  });
  it("puts the latest published first, then the story's date", () => {
    const list = sortNewest([
      item({ id: "old-story-today", item_date: "2026-12-20", published_at: "2026-12-23T07:40:00Z" }),
      item({ id: "yesterday", item_date: "2026-12-23", published_at: "2026-12-22T08:00:00Z" }),
      item({ id: "new-story-today", item_date: "2026-12-22", published_at: "2026-12-23T07:40:00Z" }),
    ]);
    expect(list.map((i) => i.id)).toEqual(["new-story-today", "old-story-today", "yesterday"]);
  });
  it("tags items published in the last day as new", () => {
    expect(isNew(item({ published_at: "2026-12-23T01:00:00Z" }), now)).toBe(true);
    expect(isNew(item({ published_at: "2026-12-22T01:00:00Z" }), now)).toBe(false);
  });
  it("writes date ranges", () => {
    expect(dateRange("2027-01-08", "2027-01-10")).toBe("8-10 Jan");
    expect(dateRange("2027-01-21", null)).toBe("21 Jan");
    expect(dateRange("2027-01-30", "2027-02-02")).toBe("30 Jan - 2 Feb");
  });
});

import { countFresh, pastEvents } from "./rules";

describe("Creator Industry checks (23 Dec)", () => {
  const now = Date.parse("2026-12-23T06:00:00Z");
  const item = (over: Partial<NewsItem>): NewsItem => ({
    id: "x", kind: "event", title: "t", summary: "", tag: null, source_name: "s", url: "https://x.in", item_date: null, end_date: null,
    city_slug: null, place: null, published_at: "2026-12-01T00:00:00Z", ...over,
  });
  it("counts only items published since the member last looked", () => {
    const items = [item({ published_at: "2026-12-22T10:00:00Z" }), item({ published_at: "2026-12-10T10:00:00Z" })];
    expect(countFresh(items, "2026-12-21T00:00:00Z", now)).toBe(1);
    expect(countFresh(items, "2026-12-23T00:00:00Z", now)).toBe(0);
  });
  it("archives finished events and never lists upcoming ones as past", () => {
    const done = item({ id: "done", item_date: "2026-12-10", end_date: "2026-12-12" });
    const soon = item({ id: "soon", item_date: "2027-01-08", end_date: "2027-01-10" });
    const old = item({ id: "old", item_date: "2026-08-01", end_date: "2026-08-02" });
    expect(pastEvents([done, soon, old], now).map((e) => e.id)).toEqual(["done"]);
  });
});
