import type { ReactNode } from "react";
import { getStarterSteps } from "@/lib/feed/data";
import { getBrandChats, getOwnBrandCollabs } from "@/lib/brand-collabs/data";
import { getOwnOrganisation, type Organisation } from "@/lib/org/data";
import { getOwnPlatforms, getProfileById } from "@/lib/profile/data";
import { ensureProfile } from "@/lib/profile/ensure";
import type { createClient } from "@/lib/supabase/server";
import { BrandSummary } from "./brand-profile";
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

export type BrandShell = { org: Organisation; collabs: number; chats: number };

/** The brand's left column: their row plus open brand collabs and chats. */
export async function loadBrandShell(supabase: Client, org: Organisation): Promise<BrandShell> {
  const [collabs, chats] = await Promise.all([getOwnBrandCollabs(supabase, org.user_id), getBrandChats(supabase)]);
  return { org, collabs: collabs.filter((c) => c.status === "open").length, chats: chats.length };
}

/**
 * For pages both creators and brands can open: the creator's shell, or the brand's.
 * Creators are checked first, so they pay no extra lookup.
 */
export async function loadViewer(supabase: Client, user: Parameters<typeof ensureProfile>[1]): Promise<{ shell: Shell | null; brand: BrandShell | null }> {
  if (!(await getProfileById(supabase, user.id))) {
    const org = await getOwnOrganisation(supabase, user.id);
    if (org) return { shell: null, brand: await loadBrandShell(supabase, org) };
  }
  return { shell: await loadShell(supabase, user), brand: null };
}

/**
 * The one layout for signed-in pages, the same as Home: you on the left, the page in the middle,
 * and on the right what to do next on this page. On phones the left column hides (the tab bar
 * covers it) and the right column follows the page, so nothing ends in empty grey.
 */
export function AppShell({
  shell,
  brand = null,
  right,
  children,
}: {
  shell: Shell | null;
  /** A brand/agency login: their brand card on the left instead of a creator's. */
  brand?: BrandShell | null;
  right?: ReactNode;
  children: ReactNode;
}) {
  if (brand)
    return (
      <Columns right={right} left={<BrandSummary brand={brand.org} collabs={brand.collabs} chats={brand.chats} />}>
        {children}
      </Columns>
    );
  // Signed out (public post or collab pages): just the page, in a readable column.
  if (!shell)
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        {children}
      </div>
    );
  return (
    <Columns
      right={right}
      left={
        <ProfileSummary profile={shell.profile} connections={shell.steps.connections} posts={shell.steps.posts} platforms={shell.platforms}>
          <QuickLinks />
        </ProfileSummary>
      }
    >
      {children}
    </Columns>
  );
}

function Columns({ left, right, children }: { left: ReactNode; right?: ReactNode; children: ReactNode }) {
  return (
    <div
      className={`mx-auto grid w-full max-w-[1240px] items-start gap-6 lg:gap-5 xl:gap-6 ${
        right ? "lg:grid-cols-[220px_minmax(0,1fr)_280px] xl:grid-cols-[260px_minmax(0,1fr)_320px]" : "lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)]"
      }`}
    >
      {left}
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
      {right && (
        <StickyRail>
          <aside className="flex min-w-0 flex-col gap-4">{right}</aside>
        </StickyRail>
      )}
    </div>
  );
}
