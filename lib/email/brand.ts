import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { markSent, recipientFor, sentRecently } from "./prefs";
import { sendEmail } from "./send";
import { simpleEmail } from "./templates";

const QUIET_HOURS = 3;
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

async function emailOf(admin: ReturnType<typeof createAdminClient>, userId: string) {
  const { data } = await admin.auth.admin.getUserById(userId);
  return data?.user?.email ?? null;
}

/**
 * Tells the brand a creator said "I'm in". At most one such email a day per brand: skipped when
 * another creator already said "I'm in" on any of its collabs in the last 24 hours.
 */
export async function emailBrandInterest(collabId: string, creatorId: string, siteUrl: string) {
  const admin = createAdminClient();
  const { data: collab } = await admin.from("brand_collabs").select("org_id, requirement").eq("id", collabId).maybeSingle();
  if (!collab) return;
  const { data: mine } = await admin.from("brand_collabs").select("id").eq("org_id", collab.org_id);
  const ids = (mine ?? []).map((r) => r.id as string);
  const { count } = await admin
    .from("brand_collab_interests")
    .select("collab_id", { count: "exact", head: true })
    .in("collab_id", ids)
    .neq("creator_id", creatorId)
    .gt("created_at", hoursAgo(24));
  if ((count ?? 0) > 0) return;
  const [{ data: creator }, to] = await Promise.all([
    admin.from("creator_profiles").select("display_name").eq("user_id", creatorId).maybeSingle(),
    emailOf(admin, collab.org_id as string),
  ]);
  if (!creator || !to) return;
  const body = simpleEmail({
    lead: `${creator.display_name} is interested in your brand collab "${collab.requirement}" on Peerpop.`,
    button: { text: "See interested creators", url: `${siteUrl}/brand/collabs/${collabId}` },
    reason: "You're getting this because you posted a brand collab on Peerpop. We email about this at most once a day.",
  });
  await sendEmail({ to, subject: `${creator.display_name} is interested in your brand collab`, ...body });
}

/**
 * Tells the other side of a brand chat about a new message, at most once every 3 hours.
 * Creators: respects their "messages" email setting. Brands: skipped when they got another
 * brand-chat message in the last 3 hours.
 */
export async function emailBrandMessage(orgId: string, creatorId: string, senderId: string, siteUrl: string) {
  const admin = createAdminClient();
  const toCreator = senderId === orgId;
  if (toCreator) {
    const topic = "brand-message";
    if (await sentRecently(admin, creatorId, topic, QUIET_HOURS)) return;
    const [{ data: org }, recipient] = await Promise.all([
      admin.from("organisation_profiles").select("org_name").eq("user_id", orgId).maybeSingle(),
      recipientFor(admin, creatorId, "messages", siteUrl),
    ]);
    if (!org || !recipient) return;
    await markSent(admin, creatorId, topic);
    const body = simpleEmail({
      lead: `${org.org_name} sent you a message on Peerpop about their brand collab.`,
      button: { text: "Read and reply", url: `${siteUrl}/messages/brand/${orgId}` },
      reason: "You're getting this because you said \"I'm in\" to a brand collab on Peerpop.",
      unsubscribe: recipient.unsubscribe,
    });
    await sendEmail({ to: recipient.to, subject: `${org.org_name} messaged you on Peerpop`, ...body });
    return;
  }
  const { count } = await admin
    .from("brand_messages")
    .select("id", { count: "exact", head: true })
    .eq("org_id", orgId)
    .neq("sender_id", orgId)
    .gt("created_at", hoursAgo(QUIET_HOURS));
  if ((count ?? 0) > 1) return; // this message is one of them
  const [{ data: creator }, to] = await Promise.all([
    admin.from("creator_profiles").select("display_name, handle").eq("user_id", creatorId).maybeSingle(),
    emailOf(admin, orgId),
  ]);
  if (!creator || !to) return;
  const body = simpleEmail({
    lead: `${creator.display_name} replied to you on Peerpop.`,
    button: { text: "Open the chat", url: `${siteUrl}/brand/chat/${creator.handle}` },
    reason: "You're getting this because you're chatting with creators on Peerpop. We email about this at most once every 3 hours.",
  });
  await sendEmail({ to, subject: `${creator.display_name} replied on Peerpop`, ...body });
}
