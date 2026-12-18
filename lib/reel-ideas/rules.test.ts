import { describe, expect, it } from "vitest";
import { cleanReelUrl, nextIdeaAt, nextIdeaDue, reelIdeaEmail } from "./rules";

describe("reel ideas", () => {
  it("is due 3 days after the last idea, allowing a little slack", () => {
    const last = "2026-12-18T06:00:30Z";
    expect(nextIdeaDue(null, Date.now())).toBe(true);
    expect(nextIdeaDue(last, Date.parse("2026-12-20T06:00:00Z"))).toBe(false);
    expect(nextIdeaDue(last, Date.parse("2026-12-21T06:00:00Z"))).toBe(true);
  });

  it("names the next 11:30 AM IST run", () => {
    expect(nextIdeaAt("2026-12-18T06:00:30Z", Date.parse("2026-12-18T07:00:00Z")).toISOString()).toBe("2026-12-21T06:00:00.000Z");
    expect(nextIdeaAt(null, Date.parse("2026-12-18T07:00:00Z")).toISOString()).toBe("2026-12-19T06:00:00.000Z");
  });

  it("accepts only Instagram reel and post links, cleaned", () => {
    expect(cleanReelUrl("https://www.instagram.com/reel/C1abcDEF_9/?igsh=xyz")).toBe("https://www.instagram.com/reel/C1abcDEF_9/");
    expect(cleanReelUrl("instagram.com/someone/reel/C1abcDEF9")).toBe("https://www.instagram.com/reel/C1abcDEF9/");
    expect(cleanReelUrl("https://instagram.com/p/C1abcDEF9")).toBe("https://www.instagram.com/p/C1abcDEF9/");
    expect(cleanReelUrl("https://youtube.com/shorts/abc")).toBeNull();
    expect(cleanReelUrl("https://instagram.com/someone")).toBeNull();
  });

  it("writes a short email with the sign-off and an off link, never the founder's name", () => {
    const e = reelIdeaEmail({ name: "Riya Shah", idea: { title: "Pehla <post>", idea: "Do this", hook: "Hi" }, url: "https://www.peerpop.in/reel-ideas", unsubscribe: "https://x/u" });
    expect(e.subject).toBe("Naya reel idea: Pehla <post>");
    expect(e.html).toContain("Hi Riya,");
    expect(e.html).toContain("Pehla &lt;post&gt;");
    expect(e.text).toContain("Ek reel. Do audience.");
    expect(e.html).toContain("Stop reel idea emails");
    expect(e.text.toLowerCase()).not.toContain("ashish");
  });
});
