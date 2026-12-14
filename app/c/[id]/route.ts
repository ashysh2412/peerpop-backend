import { NextResponse } from "next/server";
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
  if (UUID.test(id)) await recordWinbackClick(id).catch((err) => console.error("winback click", err));
  const {
    data: { user },
  } = await getSessionUser(await createClient());
  const to = user ? WINBACK_LANDING : `/login?next=${encodeURIComponent(WINBACK_LANDING)}`;
  return NextResponse.redirect(new URL(to, url));
}
