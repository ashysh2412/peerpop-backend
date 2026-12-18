import { describe, expect, it } from "vitest";
import { creativeIdeaEmail, editionLabel, emailLink, nextSlot, parseExamples, parseHashtags } from "./rules";

describe("Creative Ideas", () => {
  it("numbers editions #001", () => expect(editionLabel(1)).toBe("#001"));

  it("reads examples and hashtags", () => {
    expect(parseExamples("Best friends: One plans.\n- Plain line")).toEqual([
      { label: "Best friends", text: "One plans." },
      { label: "", text: "Plain line" },
    ]);
    expect(parseHashtags("#TooFamiliarTooDifferent, Peerpop #Peerpop")).toEqual(["#TooFamiliarTooDifferent", "#Peerpop"]);
  });

  it("suggests the next slot 72 hours after the last edition", () => {
    const now = Date.parse("2026-12-18T09:00:00Z");
    expect(nextSlot(null, now).getTime()).toBe(now);
    expect(nextSlot("2026-12-18T06:00:00Z", now).toISOString()).toBe("2026-12-21T06:00:00.000Z");
  });

  it("email: teaser only, button to Home with the edition, unsubscribe, sign-off", () => {
    const e = creativeIdeaEmail({ idea: { edition: 1, email_subject: "What if?", email_body: "Line one.\n\nLine <two>." }, unsubscribe: "https://u" });
    expect(e.subject).toBe("What if?");
    expect(e.html).toContain(emailLink(1).replace(/&/g, "&"));
    expect(emailLink(1)).toBe("https://www.peerpop.in/home?idea=1&from=email#creative-idea");
    expect(e.html).toContain("Line &lt;two&gt;.");
    expect(e.html).toContain("Stop Creative Ideas emails");
    expect(e.text).toContain("One idea. Every three days.");
    expect(e.text.toLowerCase()).not.toContain("ashish");
  });
});
