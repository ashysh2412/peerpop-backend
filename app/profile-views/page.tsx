import type { Metadata } from "next";
import { BriefcaseBusiness, ChevronRight, Eye, EyeOff, Lock } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AppShell, loadShell } from "@/components/app-shell";
import { Avatar } from "@/components/avatar";
import { EmptyIcon } from "@/components/empty-icon";
import { CollabsRail } from "@/components/rail";
import { ListPageSkeleton } from "@/components/skeleton";
import { ViewsGate } from "@/components/views-gate";
import { updatedLabel } from "@/components/youtube-stats";
import { CITIES, NICHES, labelFor } from "@/lib/catalog";
import { listCollabs } from "@/lib/collabs/data";
import { type Basic, missingBasics } from "@/lib/profile/basics";
import { requireUser } from "@/lib/profile/data";
import { type BlurredVisitor, PROFILE_VIEWS_VISIBLE, creatorVisitorLine, getBlurredVisitors, getProfileVisitors, getVisitSummary, markVisitsSeen, orgVisitorLabel } from "@/lib/profile/visits";
import { setBrowsePrivately } from "./actions";
import { notFound } from "next/navigation";
import { isAdminEmail } from "@/lib/admin/access";

export const metadata: Metadata = { title: "Who viewed your profile · Peerpop" };

function currentTime() {
  return Date.now();
}

export default function ProfileViewsPage() {
  return (
    <main className="page">
      <Suspense fallback={<ListPageSkeleton tabs={false} />}>
        <Views />
      </Suspense>
    </main>
  );
}

async function Views() {
  const { supabase, user } = await requireUser("/profile-views");
  // Record-only for now: members can't open this page yet; admins can, to check it.
  if (!PROFILE_VIEWS_VISIBLE && !isAdminEmail(user.email)) notFound();
  const now = currentTime();
  const [shell, summary, visitors, { collabs }] = await Promise.all([
    loadShell(supabase, user),
    getVisitSummary(supabase),
    getProfileVisitors(supabase),
    listCollabs(supabase, { city: null, niche: null, role: null }, 0, new Date(now).toISOString()),
  ]);
  const { profile, platforms } = shell;
  const missing = missingBasics(profile, platforms);
  // The database also hides names until the basics are done; this decides what the page asks for.
  const unlocked = summary.unlocked && missing.length === 0;
  const blurred = !unlocked && summary.total > 0 ? await getBlurredVisitors(user.id) : [];
  // Everyone shown now counts as seen, so the Home line and the bell only speak about newer viewers.
  if (unlocked && !summary.private && summary.fresh > 0) await markVisitsSeen(supabase);

  const social = platforms.find((a) => (a.platform === "instagram" || a.platform === "youtube") && (a.handle || a.url));
  const done: { field: Basic; value: string }[] = [
    ...(social ? [{ field: "link" as const, value: social.handle || social.url || "" }] : []),
    ...(profile.niches.length ? [{ field: "category" as const, value: profile.niches.map((n) => labelFor(NICHES, n)).join(", ") }] : []),
    ...(profile.city_slug ? [{ field: "city" as const, value: labelFor(CITIES, profile.city_slug) }] : []),
  ];

  return (
    <AppShell shell={shell} right={<CollabsRail collabs={collabs.slice(0, 4)} />}>
      <div>
        <h1 className="page-title">Who viewed your profile</h1>
        <p className="mt-1 text-sm text-muted">Creators and brands who opened your profile in the last 30 days.</p>
      </div>

      <section className="card flex items-center gap-4 p-5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-ink">
          <Eye size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-2xl font-bold tracking-tight tabular-nums">
            {summary.total}
            {summary.fresh > 0 && (
              <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-brand">{summary.fresh} new</span>
            )}
          </p>
          <p className="text-sm text-muted">{summary.total === 1 ? "person viewed" : "people viewed"} your profile</p>
        </div>
        <Link href={`/creators/${profile.handle}`} className="btn-secondary btn-sm shrink-0">
          My profile
        </Link>
      </section>

      {!unlocked ? (
        <>
          {blurred.length > 0 && <BlurredRows people={blurred} now={now} more={summary.total - blurred.length} />}
          <ViewsGate total={summary.total} missing={missing} done={done} />
        </>
      ) : summary.private ? (
        <div className="empty">
          <EmptyIcon icon={EyeOff} />
          <p className="font-semibold text-ink">You&apos;re browsing privately</p>
          <p className="max-w-sm text-sm">People don&apos;t see when you view them, so their names are hidden from you too.</p>
        </div>
      ) : visitors.length === 0 ? (
        <div className="empty">
          <EmptyIcon icon={Eye} />
          <p className="font-semibold text-ink">No views yet</p>
          <p className="max-w-sm text-sm">Post a project or connect with a few creators. More people will visit your profile.</p>
          <Link href="/collabs" className="btn-dark btn-sm mt-1">
            See open projects
          </Link>
        </div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {visitors.map((v, i) => {
            const when = `Viewed ${updatedLabel(v.viewed_at, now)}${v.times > 1 ? ` · ${v.times} times` : ""}`;
            if (v.viewer_type !== "creator" || !v.handle) {
              return (
                <li key={`org-${i}`} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-brand">
                    <BriefcaseBusiness size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{orgVisitorLabel(v)}</span>
                    <span className="block text-xs text-muted">{when}</span>
                  </span>
                </li>
              );
            }
            const line = creatorVisitorLine(v);
            return (
              <li key={v.user_id}>
                <Link href={`/creators/${v.handle}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-sunken">
                  <Avatar path={v.photo_path} name={v.display_name ?? ""} size={48} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{v.display_name}</span>
                    {line && <span className="block truncate text-sm text-muted">{line}</span>}
                    <span className="block text-xs text-muted">{when}</span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {unlocked && (
        <form action={setBrowsePrivately} className="card flex items-center gap-3 p-4">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Browse privately</span>
            <span className="block text-sm text-muted">
              {summary.private
                ? "On. People don't see your visits, and you don't see who viewed you."
                : "Off. Turn on to hide your visits. You then won't see who viewed you either."}
            </span>
          </span>
          <input type="hidden" name="on" value={summary.private ? "0" : "1"} />
          <button type="submit" className="btn-secondary btn-sm shrink-0">
            {summary.private ? "Turn off" : "Turn on"}
          </button>
        </form>
      )}
    </AppShell>
  );
}

/**
 * Real viewers, blurred: a tiny blurred copy of their photo and a blurred bar the size of their name.
 * Only those reach the page (no names, photos or links), so it can't be un-blurred.
 */
function BlurredRows({ people, now, more }: { people: BlurredVisitor[]; now: number; more: number }) {
  return (
    <ul className="card divide-y divide-line overflow-hidden" aria-label="Viewers, hidden until your profile is complete">
      {people.map((p, i) => (
        <li key={i} className="flex items-center gap-3 px-4 py-3 select-none">
          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-sunken">
            {p.blur ? (
              // eslint-disable-next-line @next/next/no-img-element -- a 10px data: picture, nothing to optimise
              <img src={p.blur} alt="" className="h-full w-full scale-125 object-cover blur-[3px]" />
            ) : p.viewer_type === "creator" ? (
              <span className="block h-full w-full bg-gradient-to-br from-brand/60 to-line blur-[2px]" />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-ink text-brand blur-[2px]">
                <BriefcaseBusiness size={20} />
              </span>
            )}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1" aria-hidden>
            <span
              className="block truncate font-semibold text-ink/80 blur-[5px]"
              style={{ width: `${Math.min(Math.max(p.name_length, 6), 22)}ch` }}
            >
              {p.viewer_type === "creator" ? "Peerpop creator name here" : "Brand or agency name"}
            </span>
            <span className="block w-28 truncate text-sm text-muted blur-[4px]">Category · City</span>
            <span className="block text-xs text-muted">Viewed {updatedLabel(p.viewed_at, now)}</span>
          </span>
          <Lock size={16} className="shrink-0 text-muted" />
        </li>
      ))}
      {more > 0 && <li className="px-4 py-3 text-center text-sm font-semibold text-muted">+ {more} more</li>}
    </ul>
  );
}
