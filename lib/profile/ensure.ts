import "server-only";
import { io } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { getOwnOrganisation } from "@/lib/org/data";
import { sendWelcomeEmail } from "@/lib/email/lifecycle/run";
import { welcomeNewMember } from "@/lib/jodi/auto";
import type { createClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/supabase/session";
import { getProfileById } from "./data";
import { importGooglePhoto, isGooglePhotoUrl } from "./google-photo";
import { handleFromName, withSuffix } from "./handle";

/** How long sign-up waits for the welcome chat before opening the page anyway. */
const WELCOME_WAIT_MS = 5000;

type Client = Awaited<ReturnType<typeof createClient>>;

/** A name to start with: the one Google gave us, or the part of the email before the @. */
export function startingName(user: Pick<SessionUser, "email" | "user_metadata">) {
  const fromGoogle = user.user_metadata?.full_name ?? user.user_metadata?.name;
  if (typeof fromGoogle === "string" && fromGoogle.trim()) return fromGoogle.trim().slice(0, 80);
  const local = (user.email ?? "").split("@")[0].replace(/[._\-+\d]+/g, " ").trim();
  if (!local) return "New creator";
  return local.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 80);
}

/**
 * Every signed-in person gets a profile straight away, so they can use the app
 * without filling anything in. Returns it, and whether it was just made.
 */
export async function ensureProfile(supabase: Client, user: SessionUser) {
  const existing = await getProfileById(supabase, user.id);
  if (existing) return { profile: existing, created: false };
  // Brand and agency logins never get a creator profile: they go to their own welcome page.
  if (await getOwnOrganisation(supabase, user.id)) redirect("/brand");

  // Picking a free handle and naming the photo file use random numbers and the clock.
  await io();
  const display_name = startingName(user);
  const google = user.user_metadata?.avatar_url ?? user.user_metadata?.picture;
  const photo_path = isGooglePhotoUrl(google) ? await importGooglePhoto(supabase, user.id, google) : null;
  const base = handleFromName(display_name);
  for (let attempt = 0; attempt < 6; attempt++) {
    const handle = attempt === 0 ? base : withSuffix(base);
    const { error } = await supabase.from("creator_profiles").insert({ user_id: user.id, handle, display_name, photo_path, open_to_collab: true });
    if (!error || error.code !== "23505") break;
  }
  // Read it back: this also covers another tab having made it at the same moment.
  const profile = await getProfileById(supabase, user.id);
  if (!profile) throw new Error("Couldn't create a profile");
  // The Peerpop welcome chat, sent before the page opens (sending it "after" the page sometimes never happened).
  // A slow moment never holds the page up for long; Home sends it on the next visit if this one didn't.
  await Promise.race([
    welcomeNewMember(user.id, Date.now()).catch((err) => console.error("instant welcome", err)),
    new Promise((resolve) => setTimeout(resolve, WELCOME_WAIT_MS)),
  ]);
  // The welcome email (once per account; lib/email/lifecycle). after() keeps the server running until it's sent,
  // even once the page has opened; sending it inside the race above sometimes stopped halfway (24 Dec test).
  // The hourly run (/api/cron/lifecycle-emails) is the backup.
  const joinedAt = Date.now();
  after(() => sendWelcomeEmail(user.id, joinedAt).catch((err) => console.error("welcome email", err)));
  return { profile, created: true };
}
