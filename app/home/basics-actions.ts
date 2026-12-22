"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/profile/data";
import { type BasicsErrors, missingBasics, readBasics } from "@/lib/profile/basics";
import { trackBasics } from "@/lib/profile/basics-track";
import { findChannel } from "@/lib/youtube/api";
import { parseChannelUrl } from "@/lib/youtube/channel-url";

export type BasicsState = { errors?: BasicsErrors };

/** Where the popup sends creators after saving: open collabs, the ones that fit them first. */
const AFTER_COLLABS = "/collabs?from=profile";

/**
 * A YouTube channel's subscriber count, looked up from YouTube (as the Jodi form does), so the
 * new channel doesn't end up with no number. Never blocks the save: a failed lookup or a hidden
 * count just leaves the number out.
 */
async function youtubeSubscribers(url: string): Promise<{ self_followers?: number }> {
  const ref = parseChannelUrl(url);
  if (!ref) return {};
  const channel = await findChannel(ref).catch(() => null);
  return channel?.subscribers != null ? { self_followers: channel.subscribers } : {};
}

/** The popup was on screen (counted once per member; the first time is kept). */
export async function basicsShown() {
  const { user } = await requireUser("/home");
  await trackBasics(user.id, "shown");
}

/** "Skip for now" (the popup stays hidden for the rest of this visit, on the device). */
export async function basicsSkipped() {
  const { user } = await requireUser("/home");
  await trackBasics(user.id, "skipped");
}

/**
 * "Find My Collaborations": saves whichever missing details were filled in straight to the
 * creator's profile, then opens collabs that fit them. Never touches details that are already
 * there or a verified account. A new Instagram is saved with the follower count typed next to it,
 * a new YouTube channel with its subscriber count from YouTube
 * (shown as "Unverified" until checked). Sends no emails or messages.
 */
export async function saveBasics(_prev: BasicsState, form: FormData): Promise<BasicsState> {
  const { supabase, user } = await requireUser("/home");
  // "Who viewed your profile" uses the same form and goes back there to show the names.
  const afterSave = form.get("after") === "/profile-views" ? "/profile-views" : AFTER_COLLABS;
  // The admin's look-only preview (?popup=preview) saves nothing.
  if (form.get("preview") === "1") redirect(afterSave);

  const [{ data: profile }, { data: accounts }] = await Promise.all([
    supabase.from("creator_profiles").select("city_slug, niches").eq("user_id", user.id).maybeSingle(),
    supabase.from("platform_accounts").select("id, platform, url, handle, source").eq("user_id", user.id),
  ]);
  if (!profile) return { errors: { form: "Couldn't save. Please try again." } };
  const missing = missingBasics(profile as { city_slug: string | null; niches: string[] | null }, accounts ?? []);
  if (missing.length === 0) redirect(afterSave);

  const read = readBasics(form, missing);
  if (!read.ok) return { errors: read.errors };
  const { link, followers, category, city } = read.data;

  const update: Record<string, unknown> = {};
  if (city) update.city_slug = city;
  if (category) update.niches = [category];
  if (Object.keys(update).length) {
    const { error } = await supabase.from("creator_profiles").update(update).eq("user_id", user.id);
    if (error) return { errors: { form: "Couldn't save. Please try again." } };
  }

  if (link) {
    const existing = (accounts ?? []).find((a) => a.platform === link.platform);
    // Only the server may change a verified account; this popup only ever fills an empty one.
    if (existing?.source !== "verified") {
      const fields =
        link.platform === "instagram"
          ? { handle: `@${link.username}`, url: `https://www.instagram.com/${link.username}/`, self_followers: followers }
          : { url: link.url, ...(await youtubeSubscribers(link.url)) };
      const { error } = existing
        ? await supabase.from("platform_accounts").update(fields).eq("id", existing.id)
        : await supabase.from("platform_accounts").insert({ user_id: user.id, platform: link.platform, ...fields });
      if (error) {
        if (error.code === "23505") return { errors: { link: "This page is already on another Peerpop profile." } };
        return { errors: { link: "Couldn't save your page. Please try again." } };
      }
    }
  }

  await trackBasics(user.id, "submitted");
  const stillMissing = missing.filter((m) => !(m === "link" ? link : m === "category" ? category : city));
  if (stillMissing.length === 0) await trackBasics(user.id, "completed");
  refresh();
  redirect(afterSave);
}
