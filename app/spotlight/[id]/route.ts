import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f-]{36}$/i;

/** The "View Your Spotlight" email button: counts the click, then opens the Spotlight feed post. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  if (!UUID.test(id)) return NextResponse.redirect(new URL("/home", url));
  const db = createAdminClient();
  const { data: event } = await db.from("spotlight_events").select("post_id, status").eq("id", id).maybeSingle();
  const awardId = url.searchParams.get("a");
  if (event && awardId && UUID.test(awardId)) {
    const { data: award } = await db.from("spotlight_awards").select("user_id").eq("id", awardId).eq("event_id", id).maybeSingle();
    if (award) await db.from("spotlight_activity").insert({ event_id: id, user_id: award.user_id, kind: "email_click" });
  }
  const to = event?.status === "published" && event.post_id ? `/posts/${event.post_id}` : "/home";
  return NextResponse.redirect(new URL(to, url));
}
