// Brand deals posted on Peerpop, shown first in Creator Industry's Brand Deals, marked "On Peerpop" (owner, 25 Dec).
// Pure, so it can be tested.
import { CITIES, NICHES, labelFor } from "@/lib/catalog";
import { PAY_TYPES } from "@/lib/pay/pay";
import type { NewsItem } from "./rules";

export type PeerpopDeal = {
  id: string;
  org_name: string;
  requirement: string;
  city_slug: string | null;
  niche: string | null;
  closes_at: string;
  created_at: string;
  pay_type?: string | null;
};

/** One Peerpop brand deal as a Creator Industry row. It opens the deal on Opportunities → Brand Deals. */
export function peerpopDealItem(d: PeerpopDeal): NewsItem {
  const pay = d.pay_type ? (PAY_TYPES.find(([v]) => v === d.pay_type)?.[1] ?? null) : null;
  return {
    id: `peerpop-${d.id}`,
    kind: "deal",
    title: `${d.org_name}: ${d.requirement}`,
    summary: [d.niche ? `${labelFor(NICHES, d.niche)} creators` : "Creators of any niche", d.city_slug ? `in ${labelFor(CITIES, d.city_slug)}` : "anywhere in India"].join(" "),
    tag: pay,
    source_name: d.org_name,
    url: `/brands#deal-${d.id}`,
    item_date: d.created_at.slice(0, 10),
    end_date: d.closes_at.slice(0, 10),
    city_slug: d.city_slug,
    place: d.city_slug ? labelFor(CITIES, d.city_slug) : null,
    published_at: d.created_at,
    on_peerpop: true,
  };
}

/** Peerpop's own deals (newest first) above the outside ones. */
export function withPeerpopDeals(external: NewsItem[], peerpop: PeerpopDeal[]): NewsItem[] {
  const own = [...peerpop].sort((a, b) => b.created_at.localeCompare(a.created_at)).map(peerpopDealItem);
  return [...own, ...external];
}
