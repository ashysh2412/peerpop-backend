import "server-only";
import { allAuthUsers } from "@/lib/admin/data";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Organisation } from "./data";

const DAY = 24 * 60 * 60 * 1000;
const istDay = (iso: string) => new Date(Date.parse(iso) + 5.5 * 3600_000).toISOString().slice(0, 10);

export type FunnelCounts = { opened: number; started: number; codeSent: number; completed: number; abandoned: number };
export type OrgRow = Organisation & { email: string | null; lastVisit: string | null; visitDays: number; returning: boolean };

type Event = { visit_id: string; event: string; org_type: string | null; created_at: string };

/** Registration steps per visit to /brands/join: a visit counts once per step. Abandoned = started the form but never finished. */
export function funnel(events: Event[], type?: "brand" | "agency"): FunnelCounts {
  const visits = new Map<string, { steps: Set<string>; type: string | null }>();
  for (const e of events) {
    const v = visits.get(e.visit_id) ?? { steps: new Set<string>(), type: null };
    v.steps.add(e.event);
    if (e.org_type) v.type = e.org_type;
    visits.set(e.visit_id, v);
  }
  const out: FunnelCounts = { opened: 0, started: 0, codeSent: 0, completed: 0, abandoned: 0 };
  for (const v of visits.values()) {
    if (type && v.type !== type) continue;
    const done = v.steps.has("completed");
    if (v.steps.has("opened")) out.opened++;
    if (v.steps.has("started") || v.steps.has("code_sent") || done) out.started++;
    if (v.steps.has("code_sent")) out.codeSent++;
    if (done) out.completed++;
    else if (v.steps.has("started") || v.steps.has("code_sent") || v.steps.has("verified")) out.abandoned++;
  }
  return out;
}

/** Everything Admin → Brands & agencies shows. Uses the secret key: call only after checking the viewer is an admin. */
export async function getOrgAdmin(now: number) {
  const db = createAdminClient();
  const [orgsRes, eventsRes, visitsRes, users] = await Promise.all([
    db.from("organisation_profiles").select("user_id, org_type, org_name, contact_name, industry, city_slug, website_url, instagram_handle, created_at").order("created_at", { ascending: false }).limit(5000),
    db.from("organisation_signup_events").select("visit_id, event, org_type, created_at").order("created_at").limit(50000),
    db.from("organisation_visits").select("user_id, day").limit(50000),
    allAuthUsers(db),
  ]);
  if (orgsRes.error || eventsRes.error || visitsRes.error) return null;
  const email = new Map(users.map((u) => [u.id, u.email ?? null]));
  const days = new Map<string, string[]>();
  for (const v of visitsRes.data ?? []) days.set(v.user_id, [...(days.get(v.user_id) ?? []), v.day as string]);

  const orgs: OrgRow[] = ((orgsRes.data ?? []) as Organisation[]).map((o) => {
    const d = (days.get(o.user_id) ?? []).sort();
    const joined = istDay(o.created_at);
    return { ...o, email: email.get(o.user_id) ?? null, lastVisit: d.at(-1) ?? null, visitDays: d.length, returning: d.some((x) => x > joined) };
  });
  const events = (eventsRes.data ?? []) as Event[];
  const recent = events.filter((e) => now - Date.parse(e.created_at) < 30 * DAY);
  const count = (type: string, days?: number) => orgs.filter((o) => o.org_type === type && (!days || now - Date.parse(o.created_at) < days * DAY)).length;
  return {
    orgs,
    totals: {
      brands: count("brand"),
      agencies: count("agency"),
      brandsWeek: count("brand", 7),
      agenciesWeek: count("agency", 7),
      returningBrands: orgs.filter((o) => o.org_type === "brand" && o.returning).length,
      returningAgencies: orgs.filter((o) => o.org_type === "agency" && o.returning).length,
    },
    funnel30: { all: funnel(recent), brand: funnel(recent, "brand"), agency: funnel(recent, "agency") },
    funnelAll: funnel(events),
  };
}
