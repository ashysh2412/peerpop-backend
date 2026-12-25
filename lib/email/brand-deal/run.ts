import "server-only";
import { SITE_URL } from "@/lib/email/prefs";
import { PREFERENCES_URL, isTestAddress, sendCampaign } from "@/lib/email/lifecycle/run";
import { firstName } from "@/lib/email/lifecycle/rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { BRAND_DEAL_EMAIL_MODE, type BrandDeal, brandDealCampaign, brandDealEmail, brandEmailedRecently } from "./email";

type Db = ReturnType<typeof createAdminClient>;

/**
 * Every creator who gets the email for one brand deal: a creator profile and an email address, not the
 * Peerpop account, not a brand login, and "Projects" emails (topic collabs) still on. In test mode only
 * admin and ashysh2412* logins. Members already sent this deal are left out by sendCampaign's unique key.
 */
async function audience(db: Db) {
  const users: { id: string; email: string }[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const u of data.users) if (u.email) users.push({ id: u.id, email: u.email });
    if (data.users.length < 1000) break;
  }
  const [{ data: profiles }, { data: official }, { data: orgs }, { data: settings }] = await Promise.all([
    db.from("creator_profiles").select("user_id, display_name").limit(50000),
    db.from("official_accounts").select("user_id"),
    db.from("organisation_profiles").select("user_id").limit(50000),
    db.from("email_settings").select("user_id, collabs").limit(50000),
  ]);
  const names = new Map((profiles ?? []).map((p) => [p.user_id as string, (p.display_name as string | null) ?? null]));
  const skip = new Set([...(official ?? []), ...(orgs ?? [])].map((o) => o.user_id as string));
  const off = new Set((settings ?? []).filter((s) => s.collabs === false).map((s) => s.user_id as string));
  return users
    .filter((u) => names.has(u.id) && !skip.has(u.id) && !off.has(u.id))
    .filter((u) => BRAND_DEAL_EMAIL_MODE === "live" || isTestAddress(u.email))
    .map((u) => ({ user_id: u.id, email: u.email, first_name: firstName(names.get(u.id) ?? null) }));
}

/** One-click "turn off Projects emails" links, creating the default settings row where missing. */
async function unsubTokens(db: Db, ids: string[]) {
  const out = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    await db.from("email_settings").upsert(part.map((user_id) => ({ user_id })), { onConflict: "user_id", ignoreDuplicates: true });
    const { data, error } = await db.from("email_settings").select("user_id, unsub_token").in("user_id", part);
    if (error) throw error;
    for (const s of data ?? []) out.set(s.user_id as string, s.unsub_token as string);
  }
  return out;
}

/** Loads a deal with its brand's name. Null when it is gone or closed. */
async function loadDeal(db: Db, collabId: string) {
  const { data: c } = await db.from("brand_collabs").select("*").eq("id", collabId).maybeSingle();
  if (!c || c.status !== "open") return null;
  const { data: org } = await db.from("organisation_profiles").select("org_name, org_type").eq("user_id", c.org_id).maybeSingle();
  if (!org) return null;
  return { orgId: c.org_id as string, createdAt: c.created_at as string, deal: { ...(c as object), org_name: org.org_name, org_type: org.org_type } as BrandDeal };
}

/**
 * Right after a brand posts a deal: email every creator about it, 100 per Resend batch.
 * Skipped when the same brand already emailed everyone in the last 24 hours (see BRAND_EMAIL_GAP_HOURS).
 */
export async function emailNewBrandDeal(collabId: string) {
  if (BRAND_DEAL_EMAIL_MODE === "off") return { sent: 0, failed: 0, note: "off" };
  const db = createAdminClient();
  const found = await loadDeal(db, collabId);
  if (!found) return { sent: 0, failed: 0, note: "deal not open" };
  const { data: others } = await db.from("brand_collabs").select("id").eq("org_id", found.orgId).neq("id", collabId);
  const otherCampaigns = (others ?? []).map((o) => brandDealCampaign(o.id as string));
  if (otherCampaigns.length) {
    const { data: earlier } = await db.from("campaign_sends").select("sent_at").in("campaign", otherCampaigns).eq("status", "sent").order("sent_at", { ascending: false }).limit(1);
    if (brandEmailedRecently((earlier ?? []).map((e) => e.sent_at as string), Date.now())) return { sent: 0, failed: 0, note: "brand emailed in last 24h" };
  }
  const people = await audience(db);
  if (!people.length) return { sent: 0, failed: 0, note: "nobody" };
  const tokens = await unsubTokens(db, people.map((p) => p.user_id));
  const campaign = brandDealCampaign(collabId);
  const result = await sendCampaign(db, campaign, people, (row) =>
    brandDealEmail(row.first_name, found.deal, {
      cta: `${SITE_URL}/c/${row.id}`,
      preferences: PREFERENCES_URL,
      unsubscribe: tokens.has(row.user_id) ? `${SITE_URL}/email/unsubscribe?t=${tokens.get(row.user_id)}&topic=collabs&s=${row.id}` : undefined,
    }),
  );
  console.log(`Brand deal email ${collabId}: ${result.sent} sent, ${result.failed} failed`);
  return { ...result, note: "ok" };
}
