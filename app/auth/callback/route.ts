import { NextResponse, type NextRequest } from "next/server";
import { afterJoinPath } from "@/lib/auth/after-join";
import { safeNextPath } from "@/lib/auth/safe-next";
import { ensureProfile } from "@/lib/profile/ensure";
import { createClient } from "@/lib/supabase/server";

// Google sign-in and email magic links both land here with a one-time code.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // A Brand / Agency Google sign-in: never make a creator profile; /auth/brand sends them on.
      if (searchParams.get("as") === "brand") {
        const carry = new URLSearchParams(searchParams);
        carry.delete("code");
        carry.delete("as");
        const q = carry.toString();
        return NextResponse.redirect(`${origin}/auth/brand${q ? `?${q}` : ""}`);
      }
      // Brand-new people land on the feed with a welcome note; the profile can wait.
      const { created } = await ensureProfile(supabase, data.user);
      return NextResponse.redirect(`${origin}${created ? afterJoinPath(next) : next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=link`);
}
