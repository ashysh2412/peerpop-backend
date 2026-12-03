import type { ReactNode } from "react";
import { getStarterSteps } from "@/lib/feed/data";
import { getOwnPlatforms } from "@/lib/profile/data";
import { ensureProfile } from "@/lib/profile/ensure";
import type { createClient } from "@/lib/supabase/server";
import { QuickLinks } from "./home-header";
import { ProfileSummary } from "./profile-summary";
import { StickyRail } from "./sticky-rail";

type Client = Awaited<ReturnType<typeof createClient>>;
export type Shell = Awaited<ReturnType<typeof loadShell>>;

/** What the left column needs on every signed-in page: you, your counts, your channels. */
export async function loadShell(
  supabase: Client,
  user: Parameters<typeof ensureProfile>[1],
) {
  const { profile } = await ensureProfile(supabase, user);
  const [steps, platforms] = await Promise.all([
    getStarterSteps(supabase, profile),
    getOwnPlatforms(supabase, user.id),
  ]);
  return { profile, steps, platforms };
}

/**
 * The one layout for signed-in pages, the same as Home: you on the left, the page in the middle,
 * and on the right what to do next on this page. On phones the left column hides (the tab bar
 * covers it) and the right column follows the page, so nothing ends in empty grey.
 */
export function AppShell({
  shell,
  right,
  children,
}: {
  shell: Shell | null;
  right?: ReactNode;
  children: ReactNode;
}) {
  // Signed out (public post or collab pages): just the page, in a readable column.
  if (!shell)
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        {children}
      </div>
    );
  return (
    <div
      className={`mx-auto grid w-full max-w-[1240px] items-start gap-6 lg:gap-5 xl:gap-6 ${
        right ? "lg:grid-cols-[220px_minmax(0,1fr)_280px] xl:grid-cols-[260px_minmax(0,1fr)_320px]" : "lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)]"
      }`}
    >
      <ProfileSummary
        profile={shell.profile}
        connections={shell.steps.connections}
        posts={shell.steps.posts}
        platforms={shell.platforms}
      >
        <QuickLinks />
      </ProfileSummary>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
      {right && (
        <StickyRail>
          <aside className="flex min-w-0 flex-col gap-4">{right}</aside>
        </StickyRail>
      )}
    </div>
  );
}
