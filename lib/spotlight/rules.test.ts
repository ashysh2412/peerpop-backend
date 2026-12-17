import { describe, expect, it } from "vitest";
import { editionBellEveryone, editionIntro, editionLabel, shortTitle, audienceLine, firstName, postBody, recentSpotlightDays, shortCount, slotTime, spotlightDate } from "./rules";

describe("spotlight rules", () => {
  it("formats counts", () => {
    expect(shortCount(102000)).toBe("102K");
    expect(shortCount(97900)).toBe("97.9K");
    expect(shortCount(0)).toBeNull();
    expect(shortCount(null)).toBeNull();
    expect(audienceLine("youtube", 102000)).toBe("102K YouTube subscribers");
    expect(audienceLine("instagram", null)).toBeNull();
  });
  it("dates in India time", () => {
    expect(spotlightDate("2026-12-09T20:00:00Z")).toBe("10 Dec 2026");
  });
  it("warns about Spotlights in the last 60 days only", () => {
    const now = Date.parse("2026-12-10T06:00:00Z");
    expect(recentSpotlightDays(["2026-11-19T06:00:00Z"], now)).toBe(21);
    expect(recentSpotlightDays(["2026-09-01T06:00:00Z"], now)).toBeNull();
    expect(recentSpotlightDays([null], now)).toBeNull();
  });
  it("schedules at the two timer runs", () => {
    expect(slotTime("2026-12-17", "morning")).toBe("2026-12-17T06:00:00.000Z");
    expect(slotTime("2026-12-17", "evening")).toBe("2026-12-17T14:00:00.000Z");
    expect(slotTime("17-12-2026", "morning")).toBeNull();
  });
  it("drops the repeated Spotlight name from titles", () => {
    expect(shortTitle("Peerpop Spotlight – Instagram Creators")).toBe("Instagram Creators");
    expect(shortTitle("Top Fashion Creators")).toBe("Top Fashion Creators");
    expect(shortTitle("Peerpop Spotlight")).toBe("Peerpop Spotlight");
  });
  it("writes the post and greeting", () => {
    expect(postBody({ title: "Top Instagram Creators", description: "" })).toContain("PEERPOP SPOTLIGHT: Top Instagram Creators");
    expect(firstName("  Radhika Kaushik")).toBe("Radhika");
    expect(firstName("")).toBe("there");
  });
});

describe("editions", () => {
  it("pads edition numbers", () => {
    expect(editionLabel(1)).toBe("001");
    expect(editionLabel(12)).toBe("012");
    expect(editionLabel(null)).toBe("");
  });
  it("says how many creators in the bell", () => {
    expect(editionBellEveryone(3)).toContain("celebrates three incredible creative minds.");
    expect(editionBellEveryone(1)).toContain("celebrates one incredible creative mind.");
  });
  it("uses the admin intro, else a trimmed bio", () => {
    expect(editionIntro("Hi there", "bio")).toBe("Hi there");
    expect(editionIntro("", "short bio")).toBe("short bio");
    const long = editionIntro(null, "word ".repeat(100), 50);
    expect(long.length).toBeLessThanOrEqual(51);
    expect(long.endsWith("…")).toBe(true);
  });
});
