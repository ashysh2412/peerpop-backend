import { describe, expect, it } from "vitest";
import { peerpopDealItem, withPeerpopDeals } from "./peerpop-deals";
import type { NewsItem } from "./rules";

const deal = { id: "d1", org_name: "Chai Co", requirement: "Reels for our new masala chai", city_slug: null, niche: null, closes_at: "2027-01-08T00:00:00Z", created_at: "2026-12-25T08:00:00Z", pay_type: "paid" };

describe("Peerpop brand deals in Creator Industry", () => {
  it("marks them On Peerpop and opens the deal on Brand Deals", () => {
    const item = peerpopDealItem(deal);
    expect(item.on_peerpop).toBe(true);
    expect(item.url).toBe("/brands#deal-d1");
    expect(item.tag).toBe("Paid");
    expect(item.summary).toBe("Creators of any niche anywhere in India");
  });
  it("puts Peerpop deals first, newest first, then outside ones", () => {
    const outside = { id: "x", kind: "deal" } as NewsItem;
    const later = { ...deal, id: "d2", created_at: "2026-12-25T09:00:00Z" };
    expect(withPeerpopDeals([outside], [deal, later]).map((i) => i.id)).toEqual(["peerpop-d2", "peerpop-d1", "x"]);
  });
});
