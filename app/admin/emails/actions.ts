"use server";

import { notFound } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { sendLifecycleTest } from "@/lib/email/lifecycle/run";
import type { LifecycleKind } from "@/lib/email/lifecycle/rules";
import type { FormState } from "@/lib/profile/types";
import { createClient } from "@/lib/supabase/server";

const KINDS: LifecycleKind[] = ["welcome", "reminder", "weekly"];

/** "Send a test to me" for one of the three emails. Goes only to the signed-in admin. */
export async function lifecycleTestToMe(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const kind = String(form.get("kind")) as LifecycleKind;
  if (!KINDS.includes(kind)) return { message: "Unknown email." };
  const { data } = await supabase.auth.getUser();
  const to = data.user?.email;
  if (!to || !data.user) return { message: "Couldn't find your email address." };
  const message = await sendLifecycleTest(kind, to, data.user.id, Date.now());
  return { ok: message.startsWith("Test sent"), message };
}
