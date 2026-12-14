"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { refreshWinback, sendWinbackTest } from "@/lib/campaign/winback-d-run";
import type { FormState } from "@/lib/profile/types";
import { createClient } from "@/lib/supabase/server";

/** "Send a test to me": the campaign email, only to the signed-in admin's own address. */
export async function sendTestToMe(): Promise<FormState> {
  const supabase = await createClient();
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const { data } = await supabase.auth.getUser();
  const to = data.user?.email;
  if (!to) return { message: "Couldn't find your email address." };
  const message = await sendWinbackTest(to, Date.now(), `https://${(await headers()).get("host")}`);
  return { ok: message.startsWith("Test sent"), message };
}

/** "Refresh numbers": delivery/open status from Resend, returns and completions. Sends nothing. */
export async function refreshNumbers(): Promise<FormState> {
  if (!(await isConfirmedAdmin(await createClient()))) notFound();
  const { checked } = await refreshWinback(Date.now(), 150);
  refresh();
  return { ok: true, message: `Numbers updated (${checked} email statuses checked).` };
}
