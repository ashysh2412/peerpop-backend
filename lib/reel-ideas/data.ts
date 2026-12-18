import "server-only";
import type { createClient } from "@/lib/supabase/server";
import type { ReelIdea } from "./rules";

type Client = Awaited<ReturnType<typeof createClient>>;

export type ReelEntry = {
  id: string;
  user_id: string;
  reel_url: string;
  created_at: string;
  creator: { handle: string; display_name: string; photo_path: string | null } | null;
};

const COLS = "id, title, idea, hook, position, published_at, emailed_at, created_at";

/** Posted ideas, newest first. Empty until SQL 37 is run and the first idea is posted. */
export async function listPostedIdeas(supabase: Client, limit = 30) {
  const { data, error } = await supabase.from("reel_ideas").select(COLS).not("published_at", "is", null).order("published_at", { ascending: false }).limit(limit);
  if (error) return [];
  return (data ?? []) as ReelIdea[];
}

/** The newest posted idea, or null. */
export async function getCurrentIdea(supabase: Client) {
  return (await listPostedIdeas(supabase, 1))[0] ?? null;
}

/** Creators' reels for one idea, newest first. */
export async function getEntries(supabase: Client, ideaId: string) {
  const { data, error } = await supabase
    .from("reel_idea_entries")
    .select("id, user_id, reel_url, created_at, creator:creator_profiles(handle, display_name, photo_path)")
    .eq("idea_id", ideaId)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return [];
  return (data ?? []) as unknown as ReelEntry[];
}

/** How many reels each idea got. */
export async function entryCounts(supabase: Client, ideaIds: string[]) {
  const out = new Map<string, number>();
  if (ideaIds.length === 0) return out;
  const { data } = await supabase.from("reel_idea_entries").select("idea_id").in("idea_id", ideaIds).limit(5000);
  for (const r of data ?? []) out.set(r.idea_id as string, (out.get(r.idea_id as string) ?? 0) + 1);
  return out;
}
