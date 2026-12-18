import type { Metadata } from "next";
import { CalendarClock, EyeOff, Mail, Send, Undo2 } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { ConfirmForm } from "@/components/confirm-form";
import { CreativeIdeaArticle } from "@/components/creative-idea-article";
import { CreativeIdeaCard } from "@/components/creative-idea-card";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { allIdeas, editionStats, ideaAudience } from "@/lib/creative-ideas/admin";
import { CREATIVE_IDEAS_LIVE, creativeIdeaEmail, editionLabel, nextSlot, type CreativeIdea } from "@/lib/creative-ideas/rules";
import { requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { makeDraft, publishNow, saveEdition, scheduleEdition, sendTest, unpublish } from "../actions";
import { StatusPill, localInput, when } from "../bits";

export const metadata: Metadata = { title: "Creative Idea · Admin · Peerpop", robots: { index: false } };

function currentTime() {
  return Date.now();
}

export default function EditionPage({ params, searchParams }: PageProps<"/admin/creative-ideas/[edition]">) {
  return (
    <main className="page flex flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <Edition params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Edition({ params, searchParams }: Pick<PageProps<"/admin/creative-ideas/[edition]">, "params" | "searchParams">) {
  const { supabase } = await requireUser("/admin/creative-ideas");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const { edition: raw } = await params;
  const { msg } = await searchParams;
  const db = createAdminClient();
  const ideas = await allIdeas(db);
  const idea = ideas?.find((i) => i.edition === Number(raw));
  if (!ideas || !idea) notFound();
  const now = currentTime();
  const [stats, audience] = await Promise.all([idea.published_at ? editionStats(db, idea) : null, ideaAudience(db).catch(() => null)]);
  // Suggested time: 72 hours after the newest published or scheduled edition, at 11:30 AM.
  const latest = ideas
    .filter((i) => i.id !== idea.id && (i.published_at || i.publish_at))
    .map((i) => i.publish_at ?? i.published_at!)
    .sort()
    .pop();
  const slot = nextSlot(latest ?? null, now);
  const suggested = localInput(idea.publish_at ? new Date(idea.publish_at) : slot).slice(0, 11) + (idea.publish_at ? localInput(new Date(idea.publish_at)).slice(11) : "11:30");
  const email = creativeIdeaEmail({ idea, unsubscribe: "#" });
  const n = String(idea.edition);

  return (
    <>
      <div>
        <BackLink href="/admin/creative-ideas">Creative Ideas</BackLink>
        <h1 className="page-title flex flex-wrap items-center gap-3">
          Edition {editionLabel(idea.edition)} <StatusPill status={idea.status} />
        </h1>
        <p className="mt-1 text-sm text-muted">
          {idea.status === "scheduled" && idea.publish_at && `Goes out at the 11:30 AM run on ${when(idea.publish_at)}. `}
          {idea.published_at && `Published ${when(idea.published_at)}. `}
          {idea.emailed_at && `Emailed ${when(idea.emailed_at)}.`}
        </p>
      </div>
      {typeof msg === "string" && <p className="card border-brand bg-brand-soft p-4 text-sm">{msg}</p>}

      <section className="card flex flex-col gap-4 p-5">
        <p className="text-sm">
          <b>Email goes to:</b> {audience ? `${audience.people.length} creators (${audience.turnedOff} turned Creative Ideas emails off)` : "couldn't count right now"}. Once per edition, never again.
          {!CREATIVE_IDEAS_LIVE && " Switched off until you approve: nothing can be published or emailed yet."}
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <form action={sendTest}>
            <input type="hidden" name="edition" value={n} />
            <button className="btn-secondary btn-sm">
              <Mail size={14} /> Send test email to me
            </button>
          </form>
          {idea.status !== "published" && (
            <form action={scheduleEdition} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="edition" value={n} />
              <input type="datetime-local" name="publish_at" defaultValue={suggested} required className="input h-9 w-auto text-sm" aria-label="Publish on (India time)" />
              <button className="btn-secondary btn-sm">
                <CalendarClock size={14} /> {idea.status === "scheduled" ? "Change schedule" : "Schedule"}
              </button>
            </form>
          )}
          {idea.status === "scheduled" && (
            <form action={makeDraft}>
              <input type="hidden" name="edition" value={n} />
              <button className="btn-ghost btn-sm">
                <Undo2 size={14} /> Back to draft
              </button>
            </form>
          )}
          {idea.status !== "published" && CREATIVE_IDEAS_LIVE && (
            <ConfirmForm action={publishNow} message={`Publish ${editionLabel(idea.edition)} now${idea.emailed_at ? "" : ` and email ${audience?.people.length ?? "all"} creators`}?`}>
              <input type="hidden" name="edition" value={n} />
              <button className="btn-primary btn-sm">
                <Send size={14} /> Publish now
              </button>
            </ConfirmForm>
          )}
          {idea.status === "published" && (
            <ConfirmForm action={unpublish} message="Take this edition off Home and the archive?">
              <input type="hidden" name="edition" value={n} />
              <button className="btn-ghost btn-sm">
                <EyeOff size={14} /> Unpublish
              </button>
            </ConfirmForm>
          )}
        </div>
      </section>

      {stats && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Analytics</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <Stat label="Incomplete profiles completed through this idea" value={stats.completedViaIdea} main />
            <Stat label="Saw the Home card" value={stats.impressions} />
            <Stat label="Tapped Discover the Idea" value={stats.cardClicks} />
            <Stat label="Emails sent" value={stats.emailsSent} />
            <Stat label="Opened Home from the email" value={stats.emailClicks} />
            <Stat label="Hit the lock (incomplete profile)" value={stats.gateShown} />
            <Stat label="Tapped Complete My Profile" value={stats.completeStarted} />
            <Stat label="Unlocked the idea" value={stats.unlocks} note={`${stats.unlocksFromHome} from Home · ${stats.unlocksFromEmail} from email`} />
            <Stat label="Returning creators" value={stats.returning} note="Joined before this edition and came back for it" />
          </div>
          <p className="text-xs text-muted">Each creator is counted once per line. &quot;Emails sent&quot; is what Resend accepted; bounces show in Resend.</p>
        </section>
      )}

      <Editor idea={idea} />

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Previews</h2>
        <div className="flex flex-wrap items-start gap-6">
          <div className="flex w-[260px] flex-col gap-2">
            <p className="text-sm font-semibold text-muted">Home card, laptop</p>
            <CreativeIdeaCard idea={idea} href="#" />
          </div>
          <div className="flex w-[360px] max-w-full flex-col gap-2">
            <p className="text-sm font-semibold text-muted">Home card, phone</p>
            <CreativeIdeaCard idea={idea} href="#" />
          </div>
          <div className="flex w-[400px] max-w-full flex-col gap-2">
            <p className="text-sm font-semibold text-muted">Email · {email.subject}</p>
            <iframe title="Email preview" srcDoc={email.html} sandbox="" className="h-[560px] w-full rounded-2xl border border-line bg-white" />
          </div>
        </div>
        <div className="flex max-w-2xl flex-col gap-2">
          <p className="text-sm font-semibold text-muted">Complete idea (what creators with a complete profile see)</p>
          <CreativeIdeaArticle idea={idea} preview />
        </div>
      </section>
    </>
  );
}

function Stat({ label, value, note, main = false }: { label: string; value: number; note?: string; main?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ${main ? "bg-ink text-white" : "card"}`}>
      <p className={`text-2xl font-bold tabular-nums ${main ? "text-brand" : ""}`}>{value}</p>
      <p className={`mt-1 text-xs ${main ? "text-white/80" : "text-muted"}`}>{label}</p>
      {note && <p className={`mt-1 text-xs ${main ? "text-white/60" : "text-muted"}`}>{note}</p>}
    </div>
  );
}

function Field({ name, label, hint, value, rows, max }: { name: string; label: string; hint?: string; value: string; rows?: number; max: number }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="label">{label}</span>
      {hint && <span className="-mt-0.5 text-xs text-muted">{hint}</span>}
      {rows ? <textarea name={name} rows={rows} maxLength={max} defaultValue={value} className="textarea" /> : <input name={name} maxLength={max} defaultValue={value} className="input" />}
    </label>
  );
}

function Editor({ idea }: { idea: CreativeIdea }) {
  return (
    <form action={saveEdition} className="card flex flex-col gap-4 p-5">
      <input type="hidden" name="edition" value={String(idea.edition)} />
      <h2 className="text-lg font-semibold">Write the idea</h2>
      <Field name="title" label="Title" value={idea.title} max={120} />
      <Field name="teaser" label="Homepage teaser" hint="Shown on the Home card. Don't give the idea away." value={idea.teaser} rows={2} max={300} />
      <Field name="intro" label="Opening lines" hint="One line each." value={idea.intro} rows={3} max={600} />
      <Field name="examples" label="Examples" hint={'One per line, like "Best friends: One loves making plans, the other cancels them."'} value={idea.examples} rows={6} max={2000} />
      <Field name="how_to" label="How to make it" value={idea.how_to} rows={3} max={1000} />
      <Field name="end_with" label="End your reel with" hint="One line each." value={idea.end_with} rows={2} max={300} />
      <Field name="call_to_action" label="Call to action" value={idea.call_to_action} rows={2} max={600} />
      <Field name="hashtags" label="Hashtags" hint="Separate with spaces." value={idea.hashtags.join(" ")} max={300} />
      <h2 className="mt-2 text-lg font-semibold">Email</h2>
      <Field name="email_subject" label="Subject" value={idea.email_subject} max={150} />
      <Field name="email_body" label="Body" hint="Leave a blank line between paragraphs. The button, sign-off and unsubscribe link are added for you." value={idea.email_body} rows={5} max={1000} />
      <button className="btn-primary self-start">Save draft</button>
    </form>
  );
}
