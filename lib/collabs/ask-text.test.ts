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

import { collabAskText as ask, ONE_MESSAGE_MARKER, WELCOME_COLLAB_TEXT } from "./ask-text";
describe("one message", () => {
  it("both the new welcome and the old ask carry the marker, so nobody gets it twice", () => {
    expect(WELCOME_COLLAB_TEXT).toContain(ONE_MESSAGE_MARKER);
    expect(ask("A")).toContain(ONE_MESSAGE_MARKER);
    expect(WELCOME_COLLAB_TEXT.split("\n")[0]).toBe("Hi {name}, welcome to Peerpop! Let's find your first collab partner.");
  });
});

import { WELCOME_2412_MARKER, welcomeText } from "./ask-text";
describe("24 Dec welcome", () => {
  it("uses the first name, or none, and carries the done-marker", () => {
    expect(welcomeText("Riya Sharma").split("\n")[0]).toBe("Welcome to Peerpop, Riya! 👋");
    expect(welcomeText(null).split("\n")[0]).toBe("Welcome to Peerpop! 👋");
    expect(welcomeText("  ").split("\n")[0]).toBe("Welcome to Peerpop! 👋");
    expect(welcomeText("A")).toContain(WELCOME_2412_MARKER);
    expect(welcomeText("A").trim().endsWith("Team Peerpop")).toBe(true);
  });
});
