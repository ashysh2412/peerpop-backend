import { describe, expect, it } from "vitest";
import { creatorGroups, creatorHandles } from "./creator-links";

describe("creatorHandles", () => {
  it("finds creator links in order, once each", () => {
    const text = "Editors\nRadhika www.peerpop.in/creators/radhikakaushik\nTasneem https://peerpop.in/creators/chopchill, again www.peerpop.in/creators/RadhikaKaushik";
    expect(creatorHandles(text)).toEqual(["radhikakaushik", "chopchill"]);
  });
  it("ignores other links and pages", () => {
    expect(creatorHandles("www.peerpop.in/settings/profile and www.peerpop.in/creators and example.com/creators/abc")).toEqual([]);
  });
  it("stops at 40", () => {
    const text = Array.from({ length: 50 }, (_, i) => `www.peerpop.in/creators/user_${i}`).join(" ");
    expect(creatorHandles(text)).toHaveLength(40);
  });
});

describe("creatorGroups", () => {
  it("groups creators under the heading line above them", () => {
    const text = "Peerpop pe kaun hai?\n\nIntro line.\n\n✂️ Editors\nA www.peerpop.in/creators/aaa\nB www.peerpop.in/creators/bbb\n\n🎙️ Voiceover\nC www.peerpop.in/creators/ccc\nA again www.peerpop.in/creators/aaa\n\nOutro www.peerpop.in/settings/profile";
    expect(creatorGroups(text)).toEqual([
      { label: "✂️ Editors", handles: ["aaa", "bbb"] },
      { label: "🎙️ Voiceover", handles: ["ccc"] },
    ]);
  });
  it("gives links with no heading an empty label", () => {
    expect(creatorGroups("Meet www.peerpop.in/creators/aaa")).toEqual([{ label: "", handles: ["aaa"] }]);
  });
});
