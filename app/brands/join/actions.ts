"use server";

import { getOwnOrganisation } from "@/lib/org/data";
import { cleanSource } from "@/lib/org/catalog";
import { getProfileById } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Step = "opened" | "started" | "code_sent";
const STEPS = new Set<string>(["opened", "started", "code_sent"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Track = { visitId: string; orgType?: string | null; source?: string | null; userId?: string | null };
type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * One step of joining as a brand/agency, for Admin → Brands & agencies. Never blocks the person.
 * "verified" = got in (Google or email code); "completed" = added their company details.
 */
export async function logOrgEvent(event: Step | "verified" | "completed", t: Track) {
  if (!UUID.test(t.visitId)) return;
  try {
    await createAdminClient()
      .from("organisation_signup_events")
      .insert({
        visit_id: t.visitId,
        event,
        org_type: t.orgType === "brand" || t.orgType === "agency" ? t.orgType : null,
        source: cleanSource(t.source),
        user_id: t.userId ?? null,
      });
  } catch (err) {
    console.error("brand signup event", err);
  }
}

export async function trackSignupStep(step: Step, t: Track) {
  if (!STEPS.has(step)) return;
  await logOrgEvent(step, { ...t, userId: null });
}

export type JoinResult = { ok: true } | { ok: false; error: string; creator?: boolean };

/**
 * Makes the signed-in login a brand/agency account (company details come later, before their first
 * brand collab). Refuses creator logins. Shared by the email code below and Google (/auth/brand).
 */
export async function becomeOrganisation(supabase: Client, userId: string, source: string | null, visitId: string): Promise<JoinResult> {
  if (await getOwnOrganisation(supabase, userId)) return { ok: true };
  if (await getProfileById(supabase, userId)) {
    return { ok: false, creator: true, error: "This email already has a creator account on Peerpop. Please use a different email for your brand or agency." };
  }
  const { error } = await supabase.from("organisation_profiles").insert({ user_id: userId, signup_source: cleanSource(source) });
  if (error) {
    console.error("brand join", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  await logOrgEvent("verified", { visitId, source, userId });
  return { ok: true };
}

/** Checks the emailed code and makes the brand/agency account in one step, so no creator profile can be made in between. */
export async function verifyBrandCode(input: { email: string; code: string; visitId: string; source: string | null }): Promise<JoinResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email: input.email.trim(), token: input.code.replace(/\D/g, ""), type: "email" });
  if (error || !data.user) {
    return { ok: false, error: /rate|too many/i.test(error?.message ?? "") ? "Too many tries. Please wait a minute and try again." : "That code didn't work. Check it, or send a new one." };
  }
  const joined = await becomeOrganisation(supabase, data.user.id, input.source, input.visitId);
  if (!joined.ok && joined.creator) await supabase.auth.signOut();
  return joined;
}
