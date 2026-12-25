// "New brand deal on Peerpop" email (owner, 25 Dec 2026): every time a brand or agency posts a
// brand deal, every creator gets one email about it, except those who turned these emails off.
// Pure, so it can be tested and previewed. Sending lives in ./run.ts.
import { brandCollabFacts } from "@/lib/brand-collabs/catalog";
import { escapeHtml } from "@/lib/email/templates";
import { type Links, button, layout, p, textFooter } from "@/lib/email/lifecycle/templates";
import type { Pay } from "@/lib/pay/pay";

/**
 * off = never sent. test = sent for real, but only to admin and ashysh2412* logins (safe on the preview).
 * live = every creator. Stays on "test" until the owner says go live.
 */
export type BrandDealMode = "off" | "test" | "live";
export const BRAND_DEAL_EMAIL_MODE: BrandDealMode = "test";

/** campaign_sends.campaign for one deal: the unique (campaign, member) key means one email per member per deal. */
export const BRAND_DEAL_PREFIX = "brand-deal-";
export const brandDealCampaign = (collabId: string) => `${BRAND_DEAL_PREFIX}${collabId}`;

/** Safety against a fake or test brand: only a brand's first deal in any 24 hours emails everyone. Later ones still show on Peerpop and ring the bell. */
export const BRAND_EMAIL_GAP_HOURS = 24;

/** True when this brand already emailed everyone about another deal in the last 24 hours. */
export function brandEmailedRecently(otherDealTimes: readonly string[], now: number) {
  return otherDealTimes.some((t) => now - Date.parse(t) < BRAND_EMAIL_GAP_HOURS * 3_600_000);
}

export type BrandDeal = {
  org_name: string;
  org_type: "brand" | "agency";
  requirement: string;
  city_slug: string | null;
  niche: string | null;
  followers: string;
} & Partial<Pay>;

/** Subject: "New brand deal: Mamaearth is looking for creators". Short, so phones show it whole. */
export function brandDealSubject(d: Pick<BrandDeal, "org_name">) {
  const name = d.org_name.trim().slice(0, 40);
  return `New brand deal: ${name} is looking for creators`;
}

export function brandDealEmail(name: string | null, d: BrandDeal, links: Links) {
  const subject = brandDealSubject(d);
  const hi = name ? `Hi ${name},` : "Hi there,";
  const who = d.org_type === "agency" ? "An agency" : "A brand";
  const lead = `${who} just posted a new deal on Peerpop.`;
  const facts = brandCollabFacts(d);
  const reason = "You're getting this because you're a creator on Peerpop and brand deal emails are on.";
  const rows = facts
    .map(
      ([k, v]) =>
        `<tr><td style="padding:4px 12px 4px 0;font-size:14px;color:#5b6270;white-space:nowrap;vertical-align:top">${escapeHtml(k)}</td><td style="padding:4px 0;font-size:14px;font-weight:600;color:#111111">${escapeHtml(v)}</td></tr>`,
    )
    .join("");
  const card = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px;border:1px solid #e5e7eb;border-left:4px solid #f0b100;border-radius:12px"><tr><td style="padding:16px 18px">
<p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#111111">${escapeHtml(d.org_name)}</p>
<p style="margin:0 0 12px;font-size:17px;line-height:1.4;font-weight:700;color:#111111">${escapeHtml(d.requirement)}</p>
<table role="presentation" cellspacing="0" cellpadding="0" border="0">${rows}</table>
</td></tr></table>`;
  const body = [
    p(escapeHtml(hi)),
    p(escapeHtml(lead)),
    card,
    p(escapeHtml("Tap \"I'm in\" on Peerpop and the brand can chat with you there.")),
    button("See the brand deal", links.cta),
    p(`<b>Ek reel. Do audience.</b><br>Team Peerpop`),
  ].join("\n");
  const text = [
    hi,
    "",
    lead,
    "",
    d.org_name,
    d.requirement,
    ...facts.map(([k, v]) => `${k}: ${v}`),
    "",
    "Tap \"I'm in\" on Peerpop and the brand can chat with you there.",
    "",
    `See the brand deal: ${links.cta}`,
    "",
    "Ek reel. Do audience.",
    "Team Peerpop",
    ...textFooter(links, reason),
  ].join("\n");
  return { subject, html: layout({ preheader: `${d.org_name}: ${d.requirement}`, body, links, reason }), text };
}
