"use server";

import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { getAdminOverview } from "@/lib/admin/data";
import { missedWelcomes } from "@/lib/admin/missed-welcome";
import { welcomeNewMember } from "@/lib/jodi/auto";
import { createClient } from "@/lib/supabase/server";

/** Admin → "Send their welcome now": the normal welcome chat to everyone the check lists (each one is checked again first). */
export async function sendMissedWelcomes() {
  if (!(await isConfirmedAdmin(await createClient()))) notFound();
  const now = Date.now();
  const { users } = await getAdminOverview(now);
  for (const u of await missedWelcomes(users, now)) {
    await welcomeNewMember(u.id, now).catch((err) => console.error("missed welcome", err));
  }
  revalidatePath("/admin");
}
