import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Collab } from "./data";

/** Fewer real collabs than this and the homepage section stays hidden. */
export const PUBLIC_MIN = 3;
export const PUBLIC_MAX = 6;
/** Cache tag of the homepage box; collab actions expire it so new posts show at once. */
export const PUBLIC_COLLABS_TAG = "public-collabs";

export type PublicCollab = Pick<
  Collab,
  "id" | "title" | "city_slug" | "roles_needed" | "collab_type" | "platform" | "partner_size" | "timing" | "partner_gender" | "created_at"
> & { author: { first_name: string; photo_path: string | null } };

type Row = Omit<PublicCollab, "author"> & {
  author_id: string;
  author: { display_name: string; photo_path: string | null; is_private: boolean; is_listed: boolean } | null;
};

/**
 * Real open collabs for the signed-out homepage: only posts from the structured form, only by
 * listed, public members (not the Peerpop account), newest first. No description or contact
 * details, just the auto title, the facts and the poster's first name and photo.
 */
export async function getPublicCollabs(nowIso: string): Promise<PublicCollab[]> {
  try {
    const db = createAdminClient();
    const [{ data }, { data: official }] = await Promise.all([
      db
        .from("collab_posts")
        .select(
          "id, author_id, title, city_slug, roles_needed, collab_type, platform, partner_size, timing, partner_gender, created_at, author:creator_profiles!collab_posts_author_id_fkey(display_name, photo_path, is_private, is_listed)",
        )
        .eq("status", "open")
        .gt("closes_at", nowIso)
        .not("collab_type", "is", null)
        .order("created_at", { ascending: false })
        .limit(40),
      db.from("official_accounts").select("user_id"),
    ]);
    const skip = new Set((official ?? []).map((o) => o.user_id as string));
    return ((data ?? []) as unknown as Row[])
      .filter((c) => c.author && c.author.is_listed && !c.author.is_private && !skip.has(c.author_id))
      .slice(0, PUBLIC_MAX)
      .map((c) => {
        const { author, ...rest } = c;
        delete (rest as Partial<Row>).author_id;
        return { ...rest, author: { first_name: author!.display_name.trim().split(/\s+/)[0] ?? "", photo_path: author!.photo_path } };
      });
  } catch {
    // The homepage must never break because of this box.
    return [];
  }
}
