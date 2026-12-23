import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { NEWS_SUBJECT, newsEmail } from "@/lib/campaign/news-email";
import { newsAudience, newsEmailStats } from "@/lib/campaign/news-email-run";
import { requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { NewsRefreshButton, NewsSendButton, NewsTestButton } from "./buttons";

export const maxDuration = 120;
export const metadata: Metadata = { title: "Creator News email · Admin · Peerpop", robots: { index: false } };

export default function NewsEmailPage() {
  return (
    <main className="page flex max-w-3xl flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <NewsEmail />
      </Suspense>
    </main>
  );
}

async function NewsEmail() {
  const { supabase } = await requireUser("/admin/news/email");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const db = createAdminClient();
  const [{ eligible, emailsOff, already }, stats] = await Promise.all([newsAudience(db), newsEmailStats(db)]);
  const preview = newsEmail({ name: "Neha", url: "#", unsubscribe: "#" });
  const pct = (n: number) => (stats.sent ? ` (${Math.round((n / stats.sent) * 100)}%)` : "");

  return (
    <>
      <div>
        <BackLink href="/admin/news">Creator News</BackLink>
        <h1 className="page-title">Creator News email</h1>
        <p className="mt-1 text-muted">One email to every member, once. Members who turned off any Peerpop email are left out.</p>
      </div>

      {stats.sent + stats.failed > 0 && (
        <section className="card flex flex-col gap-3 p-5">
          <h2 className="text-lg font-semibold">Reaction</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Sent", stats.sent],
              ["Failed", stats.failed],
              ["Clicked the button", stats.clicked],
              ["Came back to Peerpop", stats.returned],
            ].map(([label, n]) => (
              <li key={label} className="rounded-2xl bg-sunken p-3">
                <p className="text-2xl font-semibold tabular-nums">{n}</p>
                <p className="text-xs text-muted">
                  {label}
                  {label !== "Sent" && label !== "Failed" ? pct(Number(n)) : ""}
                </p>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted">
            Opened and delivered: in Resend → Emails, search &quot;{NEWS_SUBJECT}&quot; (or export the list), like the December email.
          </p>
          <NewsRefreshButton />
        </section>
      )}

      <section className="card flex flex-col gap-3 p-5">
        <h2 className="text-lg font-semibold">Send</h2>
        <p className="text-sm">
          <b>{eligible.length}</b> members will get it. {emailsOff} turned emails off, {already} already got it.
        </p>
        <NewsTestButton />
        <NewsSendButton count={eligible.length} />
      </section>

      <section className="card flex flex-col gap-2 p-5">
        <h2 className="text-lg font-semibold">The email</h2>
        <p className="text-sm text-muted">Subject: {preview.subject}</p>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface p-4" dangerouslySetInnerHTML={{ __html: preview.html }} />
      </section>
    </>
  );
}
