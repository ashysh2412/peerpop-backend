"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { WINBACK_TONIGHT } from "@/lib/campaign/winback-d";
import { refreshWinback, sendWinbackRun, sendWinbackTest } from "@/lib/campaign/winback-d-run";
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
  const { checked } = await refreshWinback(Date.now(), 500);
  refresh();
  return { ok: true, message: `Numbers updated (${checked} email statuses checked).` };
}

/** "Schedule for 10:00 PM tonight": everyone due now gets the email, held by Resend until 10:00 PM IST. Once each. */
export async function scheduleTonight(): Promise<FormState> {
  if (!(await isConfirmedAdmin(await createClient()))) notFound();
  const { sent, note } = await sendWinbackRun(Date.now(), { limit: 5000, scheduledAt: WINBACK_TONIGHT });
  refresh();
  if (note === "off") return { message: "The campaign is switched off." };
  if (note === "too few open collabs") return { message: "Fewer than 3 collabs are open, so nothing was sent." };
  if (note === "no email key") return { message: "Email isn't set up here, so nothing was sent." };
  if (note === "no unsubscribe links") return { message: "Couldn't prepare the emails (unsubscribe links). Nothing was sent." };
  if (sent === 0) return { message: "Nothing was sent. Please send Claude a screenshot." };
  return { ok: true, message: `${sent} emails ${note.startsWith("scheduled") ? "scheduled for 10:00 PM IST" : "sent"}. Press again if any are still left.` };
}
