import { NextResponse } from "next/server";
import { BRAND_DEAL_PREFIX } from "@/lib/email/brand-deal/email";
import { NEWS_CAMPAIGN, NEWS_LANDING } from "@/lib/campaign/news-email";
import { WINBACK_LANDING } from "@/lib/campaign/winback-d";
import { recordWinbackClick } from "@/lib/campaign/winback-d-run";
import { REMINDER_CAMPAIGN, SECTION_PATH, WEEKLY_PREFIX, WELCOME_CAMPAIGN, isSection } from "@/lib/email/lifecycle/rules";
import { START_PATH } from "@/lib/start/where";
import { getSessionUser } from "@/lib/supabase/session";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Email buttons. Counts the click (first one only), then opens the right page on Peerpop:
 * win-back → Home; Creator News + weekly Creator Industry → /news (public, the section in ?to=);
 * welcome → /start (decides Edit profile / Discover / sign in); profile reminder → Edit profile;
 * new brand deal → that deal on Opportunities → Brand Deals.
 * Signed-out people sign in first and land on the page after.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  const campaign = UUID.test(id) ? await recordWinbackClick(id).catch((err) => console.error("campaign click", err)) : null;
  if (campaign === NEWS_CAMPAIGN) return NextResponse.redirect(new URL(NEWS_LANDING, url));
  if (campaign?.startsWith(WEEKLY_PREFIX)) {
    const to = url.searchParams.get("to");
    return NextResponse.redirect(new URL(SECTION_PATH[isSection(to) ? to : "all"], url));
  }
  if (campaign === WELCOME_CAMPAIGN) return NextResponse.redirect(new URL(START_PATH, url));
  // New brand deal email → Opportunities → Brand Deals, scrolled to that deal.
  const landing = campaign?.startsWith(BRAND_DEAL_PREFIX)
    ? `/brands#deal-${campaign.slice(BRAND_DEAL_PREFIX.length)}`
    : campaign === REMINDER_CAMPAIGN
      ? "/settings/profile"
      : WINBACK_LANDING;
  const {
    data: { user },
  } = await getSessionUser(await createClient());
  const to = user ? landing : `/login?next=${encodeURIComponent(landing)}`;
  return NextResponse.redirect(new URL(to, url));
}
