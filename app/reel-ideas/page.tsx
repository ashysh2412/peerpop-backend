import type { Metadata } from "next";
import { Clapperboard, ExternalLink } from "lucide-react";
import { InstagramIcon } from "@/components/brand-icons";
import Link from "next/link";
import { Suspense } from "react";
import { AppShell, loadShell } from "@/components/app-shell";
import { Avatar } from "@/components/avatar";
import { EmptyIcon } from "@/components/empty-icon";
import { ReelIdeaCard } from "@/components/reel-idea-card";
import { ListPageSkeleton } from "@/components/skeleton";
import { requireUser } from "@/lib/profile/data";
import { entryCounts, getEntries, listPostedIdeas } from "@/lib/reel-ideas/data";
import { nextIdeaAt } from "@/lib/reel-ideas/rules";
import { removeReel, shareReel } from "./actions";

export const metadata: Metadata = { title: "Reel ideas · Peerpop" };

function currentTime() {
  return Date.now();
}

export default function ReelIdeasPage({ searchParams }: PageProps<"/reel-ideas">) {
  return (
    <main className="page">
      <Suspense fallback={<ListPageSkeleton tabs={false} />}>
        <Ideas searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function posted(at: string, now: number) {
  const days = Math.floor((now - Date.parse(at)) / 86_400_000);
  return days <= 0 ? "Posted today" : days === 1 ? "Posted yesterday" : `Posted ${days} days ago`;
}

async function Ideas({ searchParams }: Pick<PageProps<"/reel-ideas">, "searchParams">) {
  const { supabase, user } = await requireUser("/reel-ideas");
  const { i, msg } = await searchParams;
  const now = currentTime();
  const [shell, ideas] = await Promise.all([loadShell(supabase, user), listPostedIdeas(supabase)]);
  const idea = ideas.find((x) => x.id === i) ?? ideas[0] ?? null;
  const isCurrent = !!idea && idea.id === ideas[0]?.id;
  const [entries, counts] = idea ? await Promise.all([getEntries(supabase, idea.id), entryCounts(supabase, ideas.map((x) => x.id))]) : [[], new Map<string, number>()];
  const mine = entries.find((e) => e.user_id === user.id);
  const next = isCurrent && idea?.published_at ? nextIdeaAt(idea.published_at, now) : null;
  const nextDays = next ? Math.max(1, Math.ceil((next.getTime() - now) / 86_400_000)) : 0;

  return (
    <AppShell shell={shell}>
      <div>
        <h1 className="page-title">Reel ideas</h1>
        <p className="mt-1 text-sm text-muted">Har 3 din ek naya idea. Reel banao, @officialpeerpop ko tag karo aur link yahan share karo.</p>
      </div>

      {!idea ? (
        <div className="empty">
          <EmptyIcon icon={Clapperboard} />
          <p className="font-semibold text-ink">First idea coming soon</p>
          <p className="max-w-sm text-sm">We&apos;ll email you when it&apos;s here.</p>
        </div>
      ) : (
        <>
          <ReelIdeaCard
            idea={idea}
            label={`${isCurrent ? "NEW REEL IDEA" : "REEL IDEA"} · ${posted(idea.published_at!, now).toUpperCase()}`}
            footer={
              isCurrent && next ? <p className="mt-4 text-xs text-white/60">Next idea in {nextDays} {nextDays === 1 ? "day" : "days"}</p> : null
            }
          />

          <section id="reels" className="card p-5">
            {typeof msg === "string" && <p className="mb-3 rounded-xl bg-brand-soft px-3 py-2 text-sm">{msg}</p>}
            {mine ? (
              <div className="flex flex-wrap items-center gap-3">
                <p className="flex-1 text-sm font-semibold">Your reel is shared ✓</p>
                <a href={mine.reel_url} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm">
                  View <ExternalLink size={14} />
                </a>
                <form action={removeReel}>
                  <input type="hidden" name="idea_id" value={idea.id} />
                  <button className="btn-ghost btn-sm">Remove</button>
                </form>
              </div>
            ) : (
              <form action={shareReel} className="flex flex-col gap-2">
                <label htmlFor="reel_url" className="label">
                  Made a reel with this idea? Share it
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input type="hidden" name="idea_id" value={idea.id} />
                  <input id="reel_url" name="reel_url" type="url" inputMode="url" required placeholder="https://www.instagram.com/reel/..." className="input w-full sm:flex-1" />
                  <button className="btn-primary shrink-0">Share my reel</button>
                </div>
              </form>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-base font-bold">
              Reels made with this idea{entries.length > 0 && <span className="text-muted"> · {entries.length}</span>}
            </h2>
            {entries.length === 0 ? (
              <p className="card p-5 text-sm text-muted">No reels yet. Be the first one!</p>
            ) : (
              <ul className="card divide-y divide-line overflow-hidden">
                {entries.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                    {e.creator ? (
                      <Link href={`/creators/${e.creator.handle}`} className="flex min-w-0 flex-1 items-center gap-3">
                        <Avatar path={e.creator.photo_path} name={e.creator.display_name} size={44} />
                        <span className="truncate font-semibold">{e.creator.display_name}</span>
                      </Link>
                    ) : (
                      <span className="flex-1" />
                    )}
                    <a href={e.reel_url} target="_blank" rel="noopener noreferrer" className="btn-dark btn-sm shrink-0">
                      <InstagramIcon size={14} /> Watch
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {ideas.length > 1 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold">Earlier ideas</h2>
              <ul className="card divide-y divide-line overflow-hidden">
                {ideas
                  .filter((x) => x.id !== idea.id)
                  .map((x) => (
                    <li key={x.id}>
                      <Link href={`/reel-ideas?i=${x.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-sunken">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{x.title}</span>
                          <span className="block text-xs text-muted">
                            {posted(x.published_at!, now)} · {counts.get(x.id) ?? 0} {(counts.get(x.id) ?? 0) === 1 ? "reel" : "reels"}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </>
      )}
    </AppShell>
  );
}
