"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/profile/data";

/** "Browse privately": your visits aren't saved, and you see only how many viewed you, not who. */
export async function setBrowsePrivately(form: FormData) {
  const { supabase } = await requireUser("/profile-views");
  await supabase.rpc("set_browse_privately", { on_off: form.get("on") === "1" });
  refresh();
}
