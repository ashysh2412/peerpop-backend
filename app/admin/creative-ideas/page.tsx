import type { Metadata } from "next";
import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { allIdeas, editionStats } from "@/lib/creative-ideas/admin";
import { CREATIVE_IDEAS_LIVE, editionLabel } from "@/lib/creative-ideas/rules";
import { requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { createEdition } from "./actions";
import { StatusPill, when } from "./bits";

export const metadata: Metadata = { title: "Creative Ideas · Admin · Peerpop", robots: { index: false } };

export default function AdminCreativeIdeasPage({ searchParams }: PageProps<"/admin/creative-ideas">) {
  return (
    <main className="page flex flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <List searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function List({ searchParams }: Pick<PageProps<"/admin/creative-ideas">, "searchParams">) {
  const { supabase } = await requireUser("/admin/creative-ideas");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const { msg } = await searchParams;
  const db = createAdminClient();
  const ideas = await allIdeas(db);
  const stats = ideas ? await Promise.all(ideas.map((i) => (i.published_at ? editionStats(db, i) : null))) : [];

  return (
    <>
      <div className="flex flex-wrap items-end gap-4">
        <div className="mr-auto">
          <BackLink href="/admin">Admin</BackLink>
          <h1 className="page-title">Creative Ideas</h1>
          <p className="mt-1 text-muted">One idea every three days. Home shows the teaser; the full idea opens for creators with a complete profile. Each edition is emailed once.</p>
        </div>
        {ideas && (
          <form action={createEdition}>
            <button className="btn-primary">
              <Plus size={16} /> New edition
            </button>
          </form>
        )}
      </div>
      {typeof msg === "string" && <p className="card border-brand bg-brand-soft p-4 text-sm">{msg}</p>}
      {!CREATIVE_IDEAS_LIVE && (
        <p className="card p-4 text-sm">
          <b>Switched off until you approve.</b> You can write, preview and send yourself test emails. Nothing can be published and no member gets an email yet.
        </p>
      )}
      {!ideas ? (
        <p className="card border-brand bg-brand-soft p-4 text-sm">Run SQL 37 in Supabase first, then refresh this page.</p>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {ideas.map((idea, i) => {
            const s = stats[i];
            return (
              <li key={idea.id}>
                <Link href={`/admin/creative-ideas/${idea.edition}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-sunken">
                  <span className="w-12 shrink-0 font-bold text-muted tabular-nums">{editionLabel(idea.edition)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-semibold">{idea.title}</span>
                      <StatusPill status={idea.status} />
                    </span>
                    <span className="block text-xs text-muted">
                      {idea.status === "scheduled" && idea.publish_at ? `Goes out ${when(idea.publish_at)}` : idea.published_at ? `Published ${when(idea.published_at)}` : "Not published"}
                      {s && ` · ${s.emailsSent} emailed · ${s.unlocks} unlocked · ${s.completedViaIdea} completed profile`}
                    </span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
