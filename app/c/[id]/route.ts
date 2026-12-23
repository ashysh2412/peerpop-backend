import { NextResponse } from "next/server";
import { NEWS_CAMPAIGN, NEWS_LANDING } from "@/lib/campaign/news-email";
import { WINBACK_LANDING } from "@/lib/campaign/winback-d";
import { recordWinbackClick } from "@/lib/campaign/winback-d-run";
import { getSessionUser } from "@/lib/supabase/session";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * The "Unlock My Collaborations" email button. Counts the click (first one only), then opens Peerpop:
 * signed-in creators go straight to Home, everyone else signs in first and lands there after.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  const campaign = UUID.test(id) ? await recordWinbackClick(id).catch((err) => console.error("campaign click", err)) : null;
  // Creator News opens the public news page straight away, signed in or not.
  if (campaign === NEWS_CAMPAIGN) return NextResponse.redirect(new URL(NEWS_LANDING, url));
  const {
    data: { user },
  } = await getSessionUser(await createClient());
  const to = user ? WINBACK_LANDING : `/login?next=${encodeURIComponent(WINBACK_LANDING)}`;
  return NextResponse.redirect(new URL(to, url));
}
