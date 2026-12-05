import { describe, expect, it } from "vitest";
import { collabAskText } from "./ask-text";

describe("collabAskText", () => {
  it("asks complete members straight to post", () => {
    const t = collabAskText("Riya Sharma", []);
    expect(t).toContain("Riya, aapko kaisa collab partner chahiye?");
    expect(t).toContain("www.peerpop.in/collabs/new");
    expect(t).not.toContain("settings/profile");
  });
  it("asks others to complete their profile first, listing only what's missing", () => {
    const t = collabAskText(null, ["City", "Followers"]);
    expect(t).toContain("• City\n• Followers");
    expect(t).not.toContain("• Photo");
    expect(t.indexOf("settings/profile")).toBeLessThan(t.indexOf("collabs/new"));
  });
});
