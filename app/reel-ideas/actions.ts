"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/profile/data";
import { cleanReelUrl } from "@/lib/reel-ideas/rules";

const UUID = /^[0-9a-f-]{36}$/i;

function back(id: string, msg: string): never {
  revalidatePath("/reel-ideas");
  redirect(`/reel-ideas?i=${id}&msg=${encodeURIComponent(msg)}#reels`);
}

export async function shareReel(form: FormData) {
  const id = String(form.get("idea_id") ?? "");
  if (!UUID.test(id)) redirect("/reel-ideas");
  const { supabase, user } = await requireUser("/reel-ideas");
  const url = cleanReelUrl(String(form.get("reel_url") ?? ""));
  if (!url) back(id, "Please paste an Instagram reel link (instagram.com/reel/...).");
  const { error } = await supabase.from("reel_idea_entries").insert({ idea_id: id, user_id: user.id, reel_url: url });
  if (error) back(id, error.code === "23505" ? "You've already shared a reel for this idea." : "Couldn't share it. Please try again.");
  back(id, "Shared! Other creators can see your reel now.");
}

export async function removeReel(form: FormData) {
  const id = String(form.get("idea_id") ?? "");
  if (!UUID.test(id)) redirect("/reel-ideas");
  const { supabase, user } = await requireUser("/reel-ideas");
  await supabase.from("reel_idea_entries").delete().eq("idea_id", id).eq("user_id", user.id);
  back(id, "Removed.");
}
