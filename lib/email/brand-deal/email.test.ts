import { describe, expect, it } from "vitest";
import { brandDealEmail, brandDealSubject, brandEmailedRecently } from "./email";

const deal = { org_name: "Chai Co", org_type: "brand" as const, requirement: "Reels for our <new> masala chai", city_slug: null, niche: null, followers: "any", pay_type: "paid" as const, pay_amount: "₹5,000" };
const links = { cta: "https://www.peerpop.in/c/abc", preferences: "https://www.peerpop.in/settings/profile#emails", unsubscribe: "https://www.peerpop.in/email/unsubscribe?t=x&topic=collabs" };

describe("new brand deal email", () => {
  it("names the brand in the subject", () => {
    expect(brandDealSubject(deal)).toBe("New brand deal: Chai Co is looking for creators");
  });
  it("shows the deal safely, with the button and unsubscribe", () => {
    const e = brandDealEmail("Riya", deal, links);
    expect(e.html).toContain("Hi Riya,");
    expect(e.html).toContain("Reels for our &lt;new&gt; masala chai");
    expect(e.html).toContain("See the brand deal");
    expect(e.html).toContain(links.unsubscribe);
    expect(e.text).toContain("Compensation: Paid");
    expect(e.text).toContain("Ek reel. Do audience.");
  });
  it("lets a brand email everyone at most once a day", () => {
    const now = Date.parse("2026-12-25T12:00:00Z");
    expect(brandEmailedRecently(["2026-12-25T01:00:00Z"], now)).toBe(true);
    expect(brandEmailedRecently(["2026-12-24T11:00:00Z"], now)).toBe(false);
    expect(brandEmailedRecently([], now)).toBe(false);
  });
});
