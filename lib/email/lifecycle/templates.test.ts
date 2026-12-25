import { describe, expect, it } from "vitest";
import { reminderEmail, weeklyEmail, welcomeEmail } from "./templates";

const links = { cta: "https://www.peerpop.in/c/abc", preferences: "https://www.peerpop.in/settings/profile#emails", unsubscribe: "https://www.peerpop.in/email/unsubscribe?t=1" };

describe("lifecycle emails", () => {
  it("welcome uses the first name, the button and the brief's words", () => {
    const e = welcomeEmail("Neha", links);
    expect(e.subject).toBe("Welcome to Peerpop, Neha!");
    expect(e.html).toContain("Hey Neha,");
    expect(e.html).toContain("Get Started on Peerpop");
    expect(e.html).toContain("#f0b100");
    expect(e.text).toContain("Ek reel. Do audience.");
    expect(e.text).toContain("Whether you have 100 followers or 100,000, you belong here.");
    expect(welcomeEmail(null, links).subject).toBe("Welcome to Peerpop!");
  });
  it("reminder and weekly have unsubscribe links", () => {
    expect(reminderEmail("Neha", links).html).toContain("Unsubscribe");
    const w = weeklyEmail(null, { news: [], deals: [], events: [] }, Date.now(), { ...links, section: (s) => `https://x/${s}` });
    expect(w.subject).toBe("This Week in the Creator World | Peerpop");
    expect(w.html).toContain("Explore Creator Industry");
  });
  it("escapes names", () => {
    expect(welcomeEmail("<b>", links).html).not.toContain("Hey <b>");
  });
});
