import { describe, expect, it } from "vitest";
import { collabAskText } from "./ask-text";

describe("collabAskText", () => {
  it("only asks what kind of partner they want, with the form link", () => {
    const t = collabAskText("Riya Sharma");
    expect(t).toContain("Hi Riya, what kind of collab partner are you looking for?");
    expect(t).toContain("www.peerpop.in/collabs/new");
    expect(t).not.toContain("settings/profile");
  });
});
