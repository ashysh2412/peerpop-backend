import { describe, expect, it } from "vitest";
import { newsEmail } from "./news-email";

describe("newsEmail", () => {
  it("uses the approved words, the name and one button", () => {
    const e = newsEmail({ name: "Neha", url: "https://www.peerpop.in/c/abc", unsubscribe: "https://u" });
    expect(e.subject).toBe("New on Peerpop: Creator News, every day");
    expect(e.text).toContain("Hi Neha,");
    expect(e.html.match(/See today's Creator News/g)).toHaveLength(1);
    expect(e.html).toContain("https://www.peerpop.in/c/abc");
    expect(e.html).toContain("Ek reel. Do audience.");
    expect(e.html).toContain("#f0b100");
    expect(e.html).toContain("Turn off these emails");
    expect(e.html).not.toMatch(/Ashish/i);
  });
  it("says Hi there without a name and escapes", () => {
    expect(newsEmail({ name: null, url: "u" }).text).toContain("Hi there,");
    expect(newsEmail({ name: "<b>", url: "u" }).html).toContain("Hi &lt;b&gt;,");
  });
});
