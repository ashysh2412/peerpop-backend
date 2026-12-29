import { NextResponse, type NextRequest } from "next/server";
import { becomeOrganisation } from "@/app/brands/join/actions";
import { safeNextPath } from "@/lib/auth/safe-next";
import { createClient } from "@/lib/supabase/server";

/**
 * Where a Brand / Agency Google sign-in lands. Never makes a creator profile:
 * - a registered brand/agency, or someone new, goes to the brand home (new ones become a brand account
 *   now; company details are asked before their first brand collab),
 * - a creator account is signed out and told to use another Google account.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origin}/login?as=brand&error=link`);

  const source = searchParams.get("utm_source") ?? searchParams.get("source") ?? searchParams.get("ref");
  const joined = await becomeOrganisation(supabase, user.id, source, crypto.randomUUID());
  if (!joined.ok) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?as=brand&error=${joined.creator ? "creator" : "link"}`);
  }
  // Back to the project they came from (brands can look at projects), else their home.
  const next = safeNextPath(searchParams.get("next"));
  return NextResponse.redirect(`${origin}${next.startsWith("/collabs") ? next : "/brand"}`);
}
