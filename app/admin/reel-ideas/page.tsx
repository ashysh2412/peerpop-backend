import type { Metadata } from "next";
import { ArrowUp, ExternalLink, Mail, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { ConfirmForm } from "@/components/confirm-form";
import { ReelIdeaCard } from "@/components/reel-idea-card";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { requireUser } from "@/lib/profile/data";
import { REEL_IDEAS_ON, nextIdeaAt, reelIdeaEmail, type ReelIdea } from "@/lib/reel-ideas/rules";
import { adminIdeas, ideaAudience, ideaUrl } from "@/lib/reel-ideas/run";
import { createAdminClient } from "@/lib/supabase/admin";
import { addIdea, deleteIdea, editIdea, makeNext, postNow, sendTest } from "./actions";

export const metadata: Metadata = { title: "Reel ideas · Admin · Peerpop", robots: { index: false } };

function currentTime() {
  return Date.now();
}

export default function AdminReelIdeasPage({ searchParams }: PageProps<"/admin/reel-ideas">) {
  return (
    <main className="page flex flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <Ideas searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const IST = { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" } as const;

async function Ideas({ searchParams }: Pick<PageProps<"/admin/reel-ideas">, "searchParams">) {
  const { supabase } = await requireUser("/admin/reel-ideas");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const { msg } = await searchParams;
  const db = createAdminClient();
  const now = currentTime();
  const ideas = await adminIdeas(db);

  if (!ideas)
    return (
      <>
        <Header />
        <p className="card border-brand bg-brand-soft p-4 text-sm">Run SQL 37 in Supabase first, then refresh this page.</p>
      </>
    );

  const [audience, sends, entries] = await Promise.all([
    ideaAudience(db).catch(() => null),
    db.from("reel_idea_emails").select("idea_id").limit(100_000),
    db.from("reel_idea_entries").select("idea_id").limit(10_000),
  ]);
  const count = (rows: { idea_id: string }[] | null, id: string) => (rows ?? []).filter((r) => r.idea_id === id).length;
  const next = ideas.queue[0];
  const last = ideas.posted[0];
  const nextAt = nextIdeaAt(last?.published_at ?? null, now);
  const sample = next ? reelIdeaEmail({ name: "Riya", idea: next, url: ideaUrl(next.id), unsubscribe: "#" }) : null;

  return (
    <>
      <Header />
      {typeof msg === "string" && <p className="card border-brand bg-brand-soft p-4 text-sm">{msg}</p>}

      <section className="card flex flex-col gap-2 p-5 text-sm">
        <p>
          <b>Automatic posting:</b>{" "}
          {REEL_IDEAS_ON ? (
            <>ON. Next idea goes out {next ? nextAt.toLocaleString("en-IN", IST) : "when you add one"} (IST).</>
          ) : (
            <>OFF until you say go live. Nothing is posted or emailed.</>
          )}
        </p>
        <p>
          <b>Email goes to:</b>{" "}
          {audience ? `${audience.people.length} creators (${audience.turnedOff} turned "Reel ideas" emails off).` : "couldn't count right now."} One email per idea,
          with a one-tap &quot;Stop reel idea emails&quot; link.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {next && (
            <form action={sendTest}>
              <input type="hidden" name="id" value={next.id} />
              <button className="btn-secondary btn-sm">
                <Mail size={14} /> Send test email to me
              </button>
            </form>
          )}
          {REEL_IDEAS_ON && next && (
            <ConfirmForm action={postNow} message={`Post "${next.title}" now and email ${audience?.people.length ?? "all"} creators?`}>
              <button className="btn-primary btn-sm">
                <Send size={14} /> Post next idea now
              </button>
            </ConfirmForm>
          )}
          <Link href="/reel-ideas" target="_blank" className="btn-ghost btn-sm">
            <ExternalLink size={14} /> Members&apos; page
          </Link>
        </div>
      </section>

      {next && sample && (
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold">Next on Home</h2>
            <ReelIdeaCard idea={next} label="NEW REEL IDEA" footer={<p className="mt-3 text-sm font-bold text-brand">Make this reel →</p>} />
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold">Its email</h2>
            <p className="text-sm text-muted">Subject: {sample.subject}</p>
            <iframe title="Email preview" srcDoc={sample.html} className="h-[620px] w-full rounded-2xl border border-line bg-white" sandbox="" />
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Queue ({ideas.queue.length})</h2>
        <p className="-mt-2 text-sm text-muted">Top one goes out next. Every 3 days, one idea.</p>
        <ul className="flex flex-col gap-3">
          {ideas.queue.map((idea, i) => (
            <li key={idea.id} className="card p-4">
              <details>
                <summary className="flex cursor-pointer items-center gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      {i === 0 && <span className="mr-2 rounded-full bg-ink px-2 py-0.5 text-xs text-brand">Next</span>}
                      {idea.title}
                    </span>
                    <span className="block truncate text-sm text-muted">{idea.idea}</span>
                  </span>
                  <span className="btn-ghost btn-sm shrink-0">Edit</span>
                </summary>
                <IdeaForm idea={idea} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {i > 0 && (
                    <form action={makeNext}>
                      <input type="hidden" name="id" value={idea.id} />
                      <button className="btn-secondary btn-sm">
                        <ArrowUp size={14} /> Send this one next
                      </button>
                    </form>
                  )}
                  <form action={sendTest}>
                    <input type="hidden" name="id" value={idea.id} />
                    <button className="btn-secondary btn-sm">
                      <Mail size={14} /> Test email to me
                    </button>
                  </form>
                  <ConfirmForm action={deleteIdea} message={`Delete "${idea.title}"?`}>
                    <input type="hidden" name="id" value={idea.id} />
                    <button className="btn-ghost btn-sm">
                      <Trash2 size={14} /> Delete
                    </button>
                  </ConfirmForm>
                </div>
              </details>
            </li>
          ))}
        </ul>
        <div className="card p-4">
          <h3 className="font-semibold">Add an idea</h3>
          <IdeaForm />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Posted ({ideas.posted.length})</h2>
        {ideas.posted.length === 0 ? (
          <p className="text-sm text-muted">Nothing posted yet.</p>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {ideas.posted.map((idea) => (
              <li key={idea.id}>
                <Link href={`/reel-ideas?i=${idea.id}`} target="_blank" className="flex items-center gap-3 px-4 py-3 hover:bg-sunken">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{idea.title}</span>
                    <span className="block text-xs text-muted">
                      {new Date(idea.published_at!).toLocaleString("en-IN", IST)} · {count(sends.data, idea.id)} emailed
                      {idea.emailed_at ? "" : " (still sending)"} · {count(entries.data, idea.id)} reels shared
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Header() {
  return (
    <div>
      <BackLink href="/admin">Admin</BackLink>
      <h1 className="page-title">Reel ideas</h1>
      <p className="mt-1 text-muted">Every 3 days at 11:30 AM the next idea goes on Home and is emailed once to every creator. Members share their reel links on the idea&apos;s page.</p>
    </div>
  );
}

function IdeaForm({ idea }: { idea?: ReelIdea }) {
  return (
    <form action={idea ? editIdea : addIdea} className="mt-3 flex flex-col gap-3">
      {idea && <input type="hidden" name="id" value={idea.id} />}
      <label className="flex flex-col gap-1">
        <span className="label">Title</span>
        <input name="title" required minLength={3} maxLength={80} defaultValue={idea?.title} className="input" placeholder="Pehla post vs aaj" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="label">The idea (how to make it)</span>
        <textarea name="idea" required minLength={10} maxLength={600} rows={3} defaultValue={idea?.idea} className="textarea" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="label">Hook line (optional)</span>
        <input name="hook" maxLength={160} defaultValue={idea?.hook} className="input" placeholder="Mera pehla reel vs aaj ka 😅" />
      </label>
      <button className="btn-primary btn-sm self-start">{idea ? "Save" : "Add to queue"}</button>
    </form>
  );
}
