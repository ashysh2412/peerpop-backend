import type { SupabaseClient } from "@supabase/supabase-js";

/** Emails allowed into /admin, from the ADMIN_EMAILS setting (comma-separated). */
export function isAdminEmail(email: string | null | undefined, list = process.env.ADMIN_EMAILS ?? "") {
  if (!email) return false;
  const allowed = list
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}

/** True when this login is the official Peerpop account (official_accounts), which the founder uses as admin too. */
export async function isOfficialAccount(supabase: SupabaseClient, userId: string | null | undefined) {
  if (!userId) return false;
  const { data } = await supabase.from("official_accounts").select("user_id").eq("user_id", userId).maybeSingle();
  return !!data;
}

/**
 * For showing admin-only things (menu link, buttons). Uses the session as given;
 * anything that reads or changes data must still go through isConfirmedAdmin.
 */
export async function looksLikeAdmin(supabase: SupabaseClient, user: { id: string; email?: string | null } | null | undefined) {
  if (!user) return false;
  return isAdminEmail(user.email) || isOfficialAccount(supabase, user.id);
}

/**
 * True only for a confirmed admin email, or the official Peerpop account. Asks
 * Supabase Auth directly instead of trusting the session token, so a sign-up
 * that merely claims the admin's email never gets in.
 */
export async function isConfirmedAdmin(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return false;
  if (user.email_confirmed_at && isAdminEmail(user.email)) return true;
  return isOfficialAccount(supabase, user.id);
}
