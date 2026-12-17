import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f-]{36}$/i;

/** The "View Your Spotlight" email button: counts the click, then opens the Spotlight feed post. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  if (!UUID.test(id)) return NextResponse.redirect(new URL("/home", url));
  const db = createAdminClient();
  const first = await db.from("spotlight_events").select("post_id, status, kind, edition").eq("id", id).maybeSingle();
  const event = first.error ? (await db.from("spotlight_events").select("post_id, status").eq("id", id).maybeSingle()).data : first.data;
  const awardId = url.searchParams.get("a");
  if (event && awardId && UUID.test(awardId)) {
    const { data: award } = await db.from("spotlight_awards").select("user_id").eq("id", awardId).eq("event_id", id).maybeSingle();
    if (award) await db.from("spotlight_activity").insert({ event_id: id, user_id: award.user_id, kind: "email_click" });
  }
  // A weekly edition opens its Spotlight page; the older kind opens the feed post.
  const e = event as { post_id: string | null; status: string; kind?: string; edition?: number | null } | null;
  const to =
    e?.status === "published" && e.kind === "edition" && e.edition
      ? `/spotlight/edition/${e.edition}`
      : e?.status === "published" && e.post_id
        ? `/posts/${e.post_id}`
        : "/home";
  return NextResponse.redirect(new URL(to, url));
}
