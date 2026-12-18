import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell, loadShell } from "@/components/app-shell";
import { CreativeIdeaArticle, publishedDate } from "@/components/creative-idea-article";
import { CreativeIdeaCard } from "@/components/creative-idea-card";
import { CreativeIdeaGate } from "@/components/creative-idea-gate";
import { ListPageSkeleton } from "@/components/skeleton";
import { CITIES, NICHES, labelFor } from "@/lib/catalog";
import { getFullIdea, getTeasers, readSource, trackIdea } from "@/lib/creative-ideas/data";
import { editionLabel } from "@/lib/creative-ideas/rules";
import { getOwnOrganisation } from "@/lib/org/data";
import { type Basic, missingBasics } from "@/lib/profile/basics";
import { requireUser } from "@/lib/profile/data";

export const metadata: Metadata = { title: "Creative Ideas · Peerpop" };

export default function CreativeIdeaPage({ params, searchParams }: PageProps<"/creative-ideas/[edition]">) {
  return (
    <main className="page">
      <Suspense fallback={<ListPageSkeleton tabs={false} />}>
        <Idea params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Idea({ params, searchParams }: Pick<PageProps<"/creative-ideas/[edition]">, "params" | "searchParams">) {
  const { edition: raw } = await params;
  const { from } = await searchParams;
  const edition = Number(raw);
  if (!Number.isInteger(edition) || edition < 1 || edition > 9999) notFound();
  const source = readSource(from);
  const here = `/creative-ideas/${edition}${source ? `?from=${source}` : ""}`;
  // Signed out: sign in or join first, then come straight back to this edition.
  const { supabase, user } = await requireUser(here);
  if (await getOwnOrganisation(supabase, user.id)) redirect("/brand");

  const [shell, teasers, full] = await Promise.all([loadShell(supabase, user), getTeasers(supabase), getFullIdea(supabase, edition, source)]);
  const teaser = teasers.find((t) => t.edition === edition);
  if (!teaser) notFound();
  // A tap on the Home card (from the feed or after the email) counts as a card click.
  if (source === "home" || source === "email") await trackIdea(supabase, edition, "card_click", source);

  if (!full) {
    // The database only gives the full idea to complete profiles, so this is the lock.
    await trackIdea(supabase, edition, "gate_shown", source);
    const { profile, platforms } = shell;
    const missing = missingBasics(profile, platforms);
    const social = platforms.find((a) => (a.platform === "instagram" || a.platform === "youtube") && (a.handle || a.url));
    const done: { field: Basic; value: string }[] = [
      ...(social ? [{ field: "link" as const, value: social.handle || social.url || "" }] : []),
      ...(profile.niches.length ? [{ field: "category" as const, value: profile.niches.map((n) => labelFor(NICHES, n)).join(", ") }] : []),
      ...(profile.city_slug ? [{ field: "city" as const, value: labelFor(CITIES, profile.city_slug) }] : []),
    ];
    return (
      <AppShell shell={shell}>
        <CreativeIdeaCard idea={teaser} href={here} />
        <CreativeIdeaGate edition={edition} after={here} missing={missing.length ? missing : ["link", "category", "city"]} done={done} />
      </AppShell>
    );
  }

  const earlier = teasers.filter((t) => t.edition !== edition);
  return (
    <AppShell shell={shell}>
      <CreativeIdeaArticle idea={full} />
      {earlier.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-bold">Previous Creative Ideas</h2>
          <ul className="card divide-y divide-line overflow-hidden">
            {earlier.map((t) => (
              <li key={t.edition}>
                <Link href={`/creative-ideas/${t.edition}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-sunken">
                  <span className="w-12 shrink-0 text-sm font-bold text-muted tabular-nums">{editionLabel(t.edition)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{t.title}</span>
                    <span className="block text-xs text-muted">{publishedDate(t.published_at)}</span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </AppShell>
  );
}
