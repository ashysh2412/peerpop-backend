"use server";

import { getOwnOrganisation } from "@/lib/org/data";
import { cleanSource } from "@/lib/org/catalog";
import { type OrgForm, validateOrg } from "@/lib/org/validate";
import { getProfileById } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Step = "opened" | "started" | "code_sent";
const STEPS = new Set<string>(["opened", "started", "code_sent"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Track = { visitId: string; orgType?: string | null; source?: string | null; userId?: string | null };

/** One step of the brand/agency registration, for Admin → Brands & agencies. Never blocks the person. */
async function log(event: Step | "verified" | "completed", t: Track) {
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
  await log(step, { ...t, userId: null });
}

export type RegisterResult = { ok: true } | { ok: false; error: string; creator?: boolean };

/** Saves the brand/agency row for the signed-in login, unless it's a creator. */
async function saveOrganisation(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, form: OrgForm, source: string | null): Promise<RegisterResult> {
  const checked = validateOrg(form);
  if (!checked.ok) return { ok: false, error: checked.error };
  if (await getOwnOrganisation(supabase, userId)) return { ok: true };
  if (await getProfileById(supabase, userId)) {
    return { ok: false, creator: true, error: "This email already has a creator account on Peerpop. Please use a different email for your brand or agency." };
  }
  const { error } = await supabase.from("organisation_profiles").insert({ user_id: userId, ...checked.value, signup_source: cleanSource(source) });
  if (error) {
    console.error("brand register", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  return { ok: true };
}

/** Checks the emailed code and registers the brand/agency in one step, so no creator profile can be made in between. */
export async function verifyAndRegister(input: { email: string; code: string; form: OrgForm; visitId: string; source: string | null }): Promise<RegisterResult> {
  const checked = validateOrg(input.form);
  if (!checked.ok) return { ok: false, error: checked.error };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email: input.email.trim(), token: input.code.replace(/\D/g, ""), type: "email" });
  if (error || !data.user) {
    return { ok: false, error: /rate|too many/i.test(error?.message ?? "") ? "Too many tries. Please wait a minute and try again." : "That code didn't work. Check it, or send a new one." };
  }
  const track = { visitId: input.visitId, orgType: input.form.org_type, source: input.source, userId: data.user.id };
  await log("verified", track);
  const saved = await saveOrganisation(supabase, data.user.id, input.form, input.source);
  if (!saved.ok && saved.creator) await supabase.auth.signOut();
  if (saved.ok) await log("completed", track);
  return saved;
}

/** For someone already logged in without any profile (for example a code verified earlier): just save the details. */
export async function registerSignedIn(input: { form: OrgForm; visitId: string; source: string | null }): Promise<RegisterResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please start again." };
  const saved = await saveOrganisation(supabase, user.id, input.form, input.source);
  if (saved.ok) await log("completed", { visitId: input.visitId, orgType: input.form.org_type, source: input.source, userId: user.id });
  return saved;
}
