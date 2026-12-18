"use server";

import { getSessionUser } from "@/lib/supabase/session";
import { trackIdea } from "@/lib/creative-ideas/data";
import { createClient } from "@/lib/supabase/server";

/** "Complete My Profile" was tapped on an edition's lock. Counted once per creator. */
export async function ideaCompleteStarted(edition: number) {
  if (!Number.isInteger(edition) || edition < 1 || edition > 9999) return;
  const supabase = await createClient();
  const { data } = await getSessionUser(supabase);
  if (data.user) await trackIdea(supabase, edition, "complete_started");
}
