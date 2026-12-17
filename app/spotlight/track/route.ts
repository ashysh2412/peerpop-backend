import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const KINDS = new Set(["view", "profile_click", "card_download", "page_view", "video_play", "connect"]);
// Signed-out visitors of the Spotlight page count too (without a name), for these.
const VISITOR_KINDS = new Set(["page_view", "video_play", "profile_click"]);
const UUID = /^[0-9a-f-]{36}$/i;

/** Records Spotlight activity: a view, a page visit, a profile opened, a video played, a Connect tap or a Story card saved. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { event?: string; kind?: string; target?: string } | null;
  if (!body?.event || !UUID.test(body.event) || !body.kind || !KINDS.has(body.kind)) return new Response(null, { status: 400 });
  const target = body.target && UUID.test(body.target) ? body.target : null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) {
    // A repeat view hits the one-view-per-member rule and is simply ignored.
    await supabase.from("spotlight_activity").insert({ event_id: body.event, user_id: data.user.id, kind: body.kind, target_user_id: target });
  } else if (VISITOR_KINDS.has(body.kind) && process.env.SUPABASE_SECRET_KEY) {
    const db = createAdminClient();
    // Only for a published Spotlight, so a made-up id can't fill the table.
    const { data: e } = await db.from("spotlight_events").select("id").eq("id", body.event).eq("status", "published").maybeSingle();
    if (e) await db.from("spotlight_activity").insert({ event_id: body.event, user_id: null, kind: body.kind, target_user_id: target });
  }
  return new Response(null, { status: 204 });
}
