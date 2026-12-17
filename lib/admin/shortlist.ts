import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";

type Db = ReturnType<typeof createAdminClient>;

/** Everyone on the admin's Shortlist, newest first. Null when SQL 35 hasn't been run yet. */
export async function getShortlist(db: Db) {
  const { data, error } = await db.from("admin_shortlist").select("user_id, note, created_at").order("created_at", { ascending: false });
  if (error) return null;
  return new Map((data ?? []).map((r) => [r.user_id as string, { note: (r.note as string | null) ?? "", at: r.created_at as string }]));
}

export async function isShortlisted(db: Db, userId: string) {
  const { data, error } = await db.from("admin_shortlist").select("user_id").eq("user_id", userId).maybeSingle();
  if (error) return null;
  return !!data;
}
