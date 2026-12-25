import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { lifecycleStats, recentLifecycleSends, recentSignupsWelcome, type LifecycleStats } from "@/lib/email/lifecycle/run";
import { LIFECYCLE_MODE, type LifecycleKind } from "@/lib/email/lifecycle/rules";
import { requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { LifecycleTestButton } from "./buttons";

export const maxDuration = 60;
export const metadata: Metadata = { title: "Welcome & weekly emails · Admin · Peerpop", robots: { index: false } };

const ABOUT: Record<LifecycleKind, [string, string]> = {
  welcome: ["Welcome email", "Right after sign-up, once per account. Never to members who joined before it went live."],
  reminder: ["Profile reminder", "Once, 72 hours after sign-up, only if city, category or Instagram/YouTube is still missing."],
  weekly: ["Weekly Creator Industry", "Monday 10:45 AM IST, at most once a week. Skipped if there's too little current news."],
};
const MODE_TEXT = { off: "Off", test: "Test: only your own emails", live: "Live: all members" } as const;

function currentTime() {
  return Date.now();
}

export default function EmailsPage() {
  return (
    <main className="page flex max-w-3xl flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <Emails />
      </Suspense>
    </main>
  );
}

async function Emails() {
  const { supabase } = await requireUser("/admin/emails");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const db = createAdminClient();
  const [signups, stats, recent] = await Promise.all([recentSignupsWelcome(db, currentTime()), lifecycleStats(db), recentLifecycleSends(db)]);
  const when = (t: string) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  return (
    <>
      <div>
        <BackLink href="/admin">Admin</BackLink>
        <h1 className="page-title">Welcome &amp; weekly emails</h1>
        <p className="mt-1 text-muted">
          No two of these (or any email campaign) reach a member within 48 hours. Members who turned off &quot;Peerpop updates&quot; or the daily summary get none.
        </p>
      </div>
      <section className="card flex flex-col gap-3 p-5">
        <h2 className="text-lg font-semibold">Sign-ups in the last 2 days: welcome email</h2>
        {signups.length === 0 ? (
          <p className="text-sm text-muted">No sign-ups in the last 2 days.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line text-sm">
            {signups.map((r) => (
              <li key={`${r.email}-${r.joined}`} className="flex flex-col gap-0.5 py-2">
                <span className="break-all font-medium">
                  {r.email} <span className="font-normal text-muted">· joined {when(r.joined)}</span>
                </span>
                <span className="text-muted">{r.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {stats.map((s) => (
        <Card key={s.kind} s={s} />
      ))}
      <section className="card flex flex-col gap-3 p-5">
        <h2 className="text-lg font-semibold">Latest sends</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-muted">None yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line text-sm">
            {recent.map((r) => (
              <li key={`${r.campaign}-${r.email}-${r.created_at}`} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="min-w-0 break-all">
                  <b>{r.campaign}</b> → {r.email}
                </span>
                <span className="text-muted">
                  {when(r.created_at)} · {r.status}
                  {r.last_event ? ` · ${r.last_event}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-sm text-muted">
        Opened and delivered come from Resend&apos;s webhook. Came back = signed in or did anything on Peerpop within 7 days after the email.
      </p>
    </>
  );
}

function Card({ s }: { s: LifecycleStats }) {
  const [title, about] = ABOUT[s.kind];
  const pct = (n: number) => (s.sent ? `${Math.round((n / s.sent) * 100)}%` : "–");
  const tiles: [string, number, boolean][] = [
    ["Sent", s.sent, false],
    ["Failed", s.failed, false],
    ["Delivered", s.delivered, true],
    ["Opened", s.opened, true],
    ["Clicked the button", s.clicked, true],
    ["Unsubscribed", s.unsubscribed, true],
    ["Bounced or spam", s.bounced, true],
    ["Came back to Peerpop", s.cameBack, true],
    ...(s.profileDone === null ? [] : ([["Profile basics done now", s.profileDone, true]] as [string, number, boolean][])),
  ];
  return (
    <section className="card flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        <span className="rounded-full bg-sunken px-3 py-1 text-xs font-semibold">{MODE_TEXT[LIFECYCLE_MODE[s.kind]]}</span>
      </div>
      <p className="text-sm text-muted">{about}</p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map(([label, n, showPct]) => (
          <li key={label} className="rounded-2xl bg-sunken p-3">
            <p className="text-2xl font-semibold tabular-nums">{n}</p>
            <p className="text-xs text-muted">
              {label}
              {showPct && s.sent ? ` (${pct(n)})` : ""}
            </p>
          </li>
        ))}
      </ul>
      <LifecycleTestButton kind={s.kind} />
    </section>
  );
}
