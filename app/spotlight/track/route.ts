import { createClient } from "@/lib/supabase/server";

const KINDS = new Set(["view", "profile_click", "card_download"]);
const UUID = /^[0-9a-f-]{36}$/i;

/** Records a Spotlight view, a profile opened from the post, or a Story card saved/shared. Signed-in members only. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { event?: string; kind?: string; target?: string } | null;
  if (!body?.event || !UUID.test(body.event) || !body.kind || !KINDS.has(body.kind)) return new Response(null, { status: 400 });
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return new Response(null, { status: 204 });
  // A repeat view hits the one-view-per-member rule and is simply ignored.
  await supabase.from("spotlight_activity").insert({
    event_id: body.event,
    user_id: data.user.id,
    kind: body.kind,
    target_user_id: body.target && UUID.test(body.target) ? body.target : null,
  });
  return new Response(null, { status: 204 });
}
