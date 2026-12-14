import { describe, expect, it } from "vitest";
import { firstName, winbackEmail, winbackSchedule, winbackStats, type WinbackRow } from "./winback-d";

describe("firstName", () => {
  it("takes the first word of a real name", () => {
    expect(firstName("Neha Sharma")).toBe("Neha");
    expect(firstName("  rishika  ")).toBe("Rishika");
    expect(firstName("Uv 777")).toBe("Uv");
    expect(firstName("प्रिया शर्मा")).toBe("प्रिया");
  });
  it("gives null (Hey there) for handles, initials and blanks", () => {
    for (const n of [null, "", "   ", "a", "uv_777", "@neha", "neha123", "x.y"]) expect(firstName(n)).toBeNull();
  });
});

describe("winbackEmail", () => {
  it("uses the founder's words, the name and one button", () => {
    const e = winbackEmail({ name: "Neha", url: "https://www.peerpop.in/c/abc", unsubscribe: "https://u" });
    expect(e.subject).toBe("Your next collaboration is waiting! 👀");
    expect(e.text).toContain("Hey Neha,");
    expect(e.html).toContain("Unlock My Collaborations");
    expect(e.html.match(/Unlock My Collaborations/g)).toHaveLength(1);
    expect(e.html).toContain("https://www.peerpop.in/c/abc");
    expect(e.html).toContain("#f0b100");
    expect(e.html).toContain("See you on Peerpop!");
    expect(e.html).not.toContain("I'm in");
    expect(e.html).not.toMatch(/Ashish/i);
  });
  it("says Hey there without a name and escapes names", () => {
    expect(winbackEmail({ name: null, url: "u" }).text).toContain("Hey there,");
    expect(winbackEmail({ name: "<b>", url: "u" }).html).toContain("Hey &lt;b&gt;,");
  });
});

describe("winbackSchedule", () => {
  it("splits into days", () => {
    expect(winbackSchedule(429, 150, "2026-12-15")).toEqual({ days: 3, lastDay: "2026-12-17" });
    expect(winbackSchedule(150, 150, "2026-12-31")).toEqual({ days: 1, lastDay: "2026-12-31" });
    expect(winbackSchedule(0, 150, "2026-12-15").days).toBe(0);
  });
});

describe("winbackStats", () => {
  const row = (p: Partial<WinbackRow>): WinbackRow => ({ status: "sent", last_event: null, sent_at: "2026-12-15T06:00:00Z", clicked_at: null, returned_at: null, completed_at: null, ...p });
  it("counts the funnel and the 72-hour window", () => {
    const s = winbackStats([
      row({ last_event: "delivered" }),
      row({ last_event: "opened", completed_at: "2026-12-17T06:00:00Z" }),
      row({ last_event: "delivered", clicked_at: "2026-12-15T07:00:00Z", returned_at: "2026-12-15T07:00:00Z", completed_at: "2026-12-20T06:00:00Z" }),
      row({ last_event: "bounced" }),
      row({ status: "failed", sent_at: null }),
    ]);
    expect(s).toEqual({ sent: 4, failed: 1, delivered: 3, opened: 2, bounced: 1, clicked: 1, returned: 1, completed: 2, completedIn72h: 1 });
  });
});
