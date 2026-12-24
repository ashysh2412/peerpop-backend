import { eventName, verifyResendSignature } from "@/lib/email/lifecycle/webhook";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Resend tells us what happened to each email (delivered, opened, clicked, bounced, marked as spam).
 * Saved on the email's campaign_sends row, for the numbers in Admin → Emails. Needs RESEND_WEBHOOK_SECRET.
 * A spam complaint also turns "Peerpop updates" off for that member.
 */
export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  if (!secret) return new Response("Not set up", { status: 503 });
  const body = await request.text();
  const ok = verifyResendSignature(
    body,
    { id: request.headers.get("svix-id"), timestamp: request.headers.get("svix-timestamp"), signature: request.headers.get("svix-signature") },
    secret,
    Date.now(),
  );
  if (!ok) return new Response("Bad signature", { status: 401 });
  let event: { type?: string; created_at?: string; data?: { email_id?: string } };
  try {
    event = JSON.parse(body);
  } catch {
    return new Response("Bad body", { status: 400 });
  }
  const name = eventName(event.type);
  const emailId = event.data?.email_id;
  if (!name || !emailId) return new Response("ignored");
  const db = createAdminClient();
  const at = event.created_at && !Number.isNaN(Date.parse(event.created_at)) ? event.created_at : new Date().toISOString();
  // Opens and clicks don't overwrite a bounce or complaint; delivery news doesn't overwrite an open.
  const { data: row } = await db.from("campaign_sends").select("id, user_id, last_event").eq("resend_id", emailId).maybeSingle();
  if (!row) return new Response("ok");
  const rank: Record<string, number> = { sent: 0, delivery_delayed: 1, delivered: 2, opened: 3, clicked: 4, failed: 5, bounced: 5, complained: 6 };
  const update: Record<string, string> = {};
  if ((rank[name] ?? 0) >= (rank[(row.last_event as string | null) ?? ""] ?? -1)) update.last_event = name;
  if (name === "opened" || name === "clicked") {
    await db.from("campaign_sends").update({ opened_at: at }).eq("id", row.id).is("opened_at", null);
  }
  if (name === "clicked") await db.from("campaign_sends").update({ clicked_at: at }).eq("id", row.id).is("clicked_at", null);
  if (Object.keys(update).length) await db.from("campaign_sends").update(update).eq("id", row.id);
  if (name === "complained") {
    await db.from("email_settings").update({ updates: false, updated_at: new Date().toISOString() }).eq("user_id", row.user_id);
  }
  return new Response("ok");
}
