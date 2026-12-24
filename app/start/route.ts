import { NextResponse } from "next/server";
import { getOwnOrganisation } from "@/lib/org/data";
import { missingBasics } from "@/lib/profile/basics";
import { getOwnPlatforms } from "@/lib/profile/data";
import { startDestination } from "@/lib/start/where";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/supabase/session";

/**
 * "Get started on Peerpop" from the welcome chat (owner, 24 Dec). One link that sends each person to their
 * next step: Edit profile while city, niche or Instagram/YouTube is missing, else Discover creators.
 * Not signed in: sign in, then back here to decide.
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);
  let to = startDestination({ signedIn: false, brand: false, missing: [] });
  if (user) {
    const [org, profile, platforms] = await Promise.all([
      getOwnOrganisation(supabase, user.id),
      supabase.from("creator_profiles").select("city_slug, niches").eq("user_id", user.id).maybeSingle(),
      getOwnPlatforms(supabase, user.id),
    ]);
    const p = profile.data ?? { city_slug: null, niches: [] };
    to = startDestination({ signedIn: true, brand: !!org, missing: missingBasics(p, platforms) });
  }
  return NextResponse.redirect(new URL(to, request.url));
}
