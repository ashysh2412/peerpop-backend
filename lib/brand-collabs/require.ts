import "server-only";
import { redirect } from "next/navigation";
import { getOwnOrganisation } from "@/lib/org/data";
import { getProfileById, requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";

function today() {
  // The day in India, for counting returning brands and agencies.
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

/** A signed-in brand/agency, or off to the right place: creators to Home, half-registered logins to /brands/join. */
export async function requireOrg(next: string) {
  const { supabase, user } = await requireUser(next);
  const org = await getOwnOrganisation(supabase, user.id);
  if (!org) redirect((await getProfileById(supabase, user.id)) ? "/home" : "/brands/join");
  // One row per day they open Peerpop, so Admin can count returning brands and agencies.
  await createAdminClient()
    .from("organisation_visits")
    .upsert({ user_id: user.id, day: today() }, { onConflict: "user_id,day", ignoreDuplicates: true })
    .then(({ error }) => error && console.error("brand visit", error));
  return { supabase, user, org };
}
