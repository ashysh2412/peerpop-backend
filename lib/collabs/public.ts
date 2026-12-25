import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseEnv } from "@/lib/supabase/env";
import type { Collab } from "./data";
import { getReplySpeeds } from "./reply-speeds";

/** With no open collab the homepage section stays hidden. */
export const PUBLIC_MIN = 1;
export const PUBLIC_MAX = 6;
/** Cache tag of the homepage box; collab actions expire it so new posts show at once. */
export const PUBLIC_COLLABS_TAG = "public-collabs";

export type PublicCollab = Pick<
  Collab,
  "id" | "title" | "city_slug" | "roles_needed" | "collab_type" | "platform" | "partner_size" | "timing" | "partner_gender" | "created_at" | "closes_at"
> & { author: { first_name: string; photo_path: string | null }; replies_fast: boolean };

type Row = Omit<PublicCollab, "author"> & {
  author_id: string;
  author: { display_name: string; photo_path: string | null; is_private: boolean; is_listed: boolean } | null;
};

/**
 * Real open collabs for the signed-out homepage: only posts from the structured form, only by
 * listed, public members (members first, then the Peerpop account), newest first. No description or contact
 * details, just the auto title, the facts and the poster's first name and photo.
 */
export async function getPublicCollabs(nowIso: string): Promise<PublicCollab[]> {
  try {
    // Without the secret key (e.g. a preview build), read as a signed-out visitor instead.
    const db = process.env.SUPABASE_SECRET_KEY
      ? createAdminClient()
      : createClient(supabaseEnv().url, supabaseEnv().key, { auth: { persistSession: false } });
    const [{ data }, { data: official }] = await Promise.all([
      db
        .from("collab_posts")
        .select(
          "id, author_id, title, city_slug, roles_needed, collab_type, platform, partner_size, timing, partner_gender, created_at, closes_at, author:creator_profiles!collab_posts_author_id_fkey(display_name, photo_path, is_private, is_listed)",
        )
        .eq("status", "open")
        .gt("closes_at", nowIso)
        .not("collab_type", "is", null)
        .order("created_at", { ascending: false })
        .limit(40),
      db.from("official_accounts").select("user_id"),
    ]);
    const skip = new Set((official ?? []).map((o) => o.user_id as string));
    const rows = (data ?? []) as unknown as Row[];
    // Collabs whose poster leaves "I'm in" unanswered for a week stay off the homepage.
    const speeds = await getReplySpeeds(rows.map((c) => c.id), Date.parse(nowIso));
    return rows
      .filter((c) => c.author && c.author.is_listed && !c.author.is_private && speeds.get(c.id) !== "quiet")
      // Members' collabs first, then the Peerpop account's.
      .sort((a, b) => Number(skip.has(a.author_id)) - Number(skip.has(b.author_id)))
      // One row per creator (their newest), so the board shows more people.
      .filter((c, i, all) => all.findIndex((x) => x.author_id === c.author_id) === i)
      .slice(0, PUBLIC_MAX)
      .map((c) => {
        const { author, ...rest } = c;
        delete (rest as Partial<Row>).author_id;
        return {
          ...rest,
          // Older titles were saved as "Looking for an Other creator…"; read them as "a creator".
          title: rest.title.replace(/^Looking for an? Other creator\b/i, "Looking for a creator").replace(/\b(\w+) or Other creator\b/i, "$1 creator"),
          author: { first_name: author!.display_name.trim().split(/\s+/)[0] ?? "", photo_path: author!.photo_path },
          replies_fast: speeds.get(c.id) === "fast",
        };
      });
  } catch {
    // The homepage must never break because of this box.
    return [];
  }
}
