import { describe, expect, it } from "vitest";
import { creatorHandles } from "./creator-links";

describe("creatorHandles", () => {
  it("finds creator links in order, once each", () => {
    const text = "Editors\nRadhika www.peerpop.in/creators/radhikakaushik\nTasneem https://peerpop.in/creators/chopchill, again www.peerpop.in/creators/RadhikaKaushik";
    expect(creatorHandles(text)).toEqual(["radhikakaushik", "chopchill"]);
  });
  it("ignores other links and pages", () => {
    expect(creatorHandles("www.peerpop.in/settings/profile and www.peerpop.in/creators and example.com/creators/abc")).toEqual([]);
  });
  it("stops at 30", () => {
    const text = Array.from({ length: 40 }, (_, i) => `www.peerpop.in/creators/user_${i}`).join(" ");
    expect(creatorHandles(text)).toHaveLength(30);
  });
});
