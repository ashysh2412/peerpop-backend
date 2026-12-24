"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { refreshNewsReturns, sendNewsEmail, sendNewsTest } from "@/lib/campaign/news-email-run";
import type { FormState } from "@/lib/profile/types";
import { createClient } from "@/lib/supabase/server";

export async function newsTestToMe(): Promise<FormState> {
  const supabase = await createClient();
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const { data } = await supabase.auth.getUser();
  const to = data.user?.email;
  if (!to) return { message: "Couldn't find your email address." };
  const message = await sendNewsTest(to, `https://${(await headers()).get("host")}`);
  return { ok: message.startsWith("Test sent"), message };
}

export async function newsSendAll(): Promise<FormState> {
  if (!(await isConfirmedAdmin(await createClient()))) notFound();
  const { sent, failed, note } = await sendNewsEmail();
  refresh();
  if (note === "no email key") return { message: "Email isn't set up here, so nothing was sent." };
  if (note === "nobody due") return { message: "Everyone has already been sent this email." };
  return { ok: true, message: `${sent} emails sent${failed ? `, ${failed} failed (press again to retry them)` : ""}.` };
}

export async function newsRefresh(): Promise<FormState> {
  if (!(await isConfirmedAdmin(await createClient()))) notFound();
  const marked = await refreshNewsReturns();
  refresh();
  return { ok: true, message: `Numbers updated (${marked} more came back).` };
}
