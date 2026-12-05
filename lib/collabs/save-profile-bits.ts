import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ProfileBits } from "./profile-bits";

/** Saves the popup's city, niche and Insta page (with followers). Verified accounts are never touched. */
export async function saveProfileBits(userId: string, b: ProfileBits): Promise<string | null> {
  const db = createAdminClient();
  if (b.city || b.niche) {
    const { data: p } = await db.from("creator_profiles").select("niches").eq("user_id", userId).maybeSingle();
    const niches = (p?.niches as string[] | null) ?? [];
    const update: Record<string, unknown> = {};
    if (b.city) update.city_slug = b.city;
    if (b.niche && !niches.includes(b.niche)) update.niches = [...niches, b.niche];
    if (Object.keys(update).length) {
      const { error } = await db.from("creator_profiles").update(update).eq("user_id", userId);
      if (error) return "Couldn't save your profile. Please try again.";
    }
  }
  if (b.instagram && b.followers) {
    const { data: ig } = await db.from("platform_accounts").select("id, source").eq("user_id", userId).eq("platform", "instagram").maybeSingle();
    if (ig?.source !== "verified") {
      const fields = { handle: `@${b.instagram}`, url: `https://www.instagram.com/${b.instagram}/`, self_followers: b.followers };
      const { error } = ig
        ? await db.from("platform_accounts").update(fields).eq("id", ig.id)
        : await db.from("platform_accounts").insert({ user_id: userId, platform: "instagram", ...fields });
      if (error) return "Couldn't save your Instagram page. Please try again.";
    }
  }
  return null;
}
