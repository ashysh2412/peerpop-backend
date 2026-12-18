import "server-only";
import type { createClient } from "@/lib/supabase/server";
import type { FullIdea, Teaser } from "./rules";

type Client = Awaited<ReturnType<typeof createClient>>;
export type IdeaKind = "impression" | "card_click" | "email_click" | "gate_shown" | "complete_started";
export type IdeaSource = "home" | "email" | "share";

export function readSource(raw: unknown): IdeaSource | null {
  return raw === "home" || raw === "email" || raw === "share" ? raw : null;
}

/** Published editions (teaser only), newest first. Empty until SQL 37 is run and an edition is published. */
export async function getTeasers(supabase: Client) {
  const { data, error } = await supabase.rpc("creative_idea_teasers");
  if (error) return [];
  return (data ?? []) as Teaser[];
}

/** The full idea, or null when the profile isn't complete (the database decides) or the edition isn't published. */
export async function getFullIdea(supabase: Client, edition: number, source: IdeaSource | null) {
  const { data, error } = await supabase.rpc("creative_idea_full", { p_edition: edition, p_source: source });
  if (error) return null;
  return ((data ?? []) as FullIdea[])[0] ?? null;
}

/** Counts one action, once per creator and edition. Never throws. */
export async function trackIdea(supabase: Client, edition: number, kind: IdeaKind, source: IdeaSource | null = null) {
  await supabase.rpc("track_creative_idea", { p_edition: edition, p_kind: kind, p_source: source }).then(
    () => undefined,
    () => undefined,
  );
}
