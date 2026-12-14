import type { Metadata } from "next";
import { Mail } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import {
  WINBACK_DAILY,
  WINBACK_MIN_OPEN_COLLABS,
  WINBACK_ON,
  WINBACK_RUN_LABEL,
  WINBACK_SUBJECT,
  WINBACK_SUCCESS_HOURS,
  WINBACK_TONIGHT,
  WINBACK_TONIGHT_LABEL,
  firstName,
  winbackEmail,
  winbackSchedule,
  winbackStats,
} from "@/lib/campaign/winback-d";
import { openCollabCount, winbackAudience, winbackRows } from "@/lib/campaign/winback-d-run";
import { SITE_URL } from "@/lib/email/prefs";
import { requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { RefreshButton, ScheduleButton, TestButton } from "./buttons";

// "Schedule for tonight" sends a few hundred emails one by one.
export const maxDuration = 300;

export const metadata: Metadata = { title: "Email campaign · Admin · Peerpop", robots: { index: false } };

const FIELD_LABEL: Record<string, string> = { link: "Instagram/YouTube", category: "Category", city: "City" };
const dayFormat = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function currentTime() {
  return Date.now();
}

/** The first 11:30 AM IST run on or after `now`, as an IST calendar day (YYYY-MM-DD). */
function nextRunDay(now: number) {
  const ist = new Date(now + 5.5 * 3600_000);
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  if (minutes >= 11 * 60 + 30) ist.setUTCDate(ist.getUTCDate() + 1);
  return ist.toISOString().slice(0, 10);
}

export default function CampaignPage({ searchParams }: PageProps<"/admin/campaign">) {
  return (
    <main className="page flex max-w-3xl flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <Campaign searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Campaign({ searchParams }: Pick<PageProps<"/admin/campaign">, "searchParams">) {
  const { supabase } = await requireUser("/admin/campaign");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const { i } = await searchParams;
  const now = currentTime();
  const db = createAdminClient();

  let audience: Awaited<ReturnType<typeof winbackAudience>>;
  try {
    audience = await winbackAudience(db, now);
  } catch {
    return (
      <section className="card flex flex-col gap-2 p-5">
        <h1 className="page-title">Email campaign</h1>
        <p className="text-danger">This page needs SQL 29 (the campaign table). Run it in Supabase, then refresh.</p>
      </section>
    );
  }
  const [open, rows] = await Promise.all([openCollabCount(db, now), winbackRows(db)]);
  const { eligible, emailsOff, already, waitingForQuiet } = audience;
  const startDay = nextRunDay(now);
  const { days, lastDay } = winbackSchedule(eligible.length, WINBACK_DAILY, startDay);
  const stats = winbackStats(rows);

  const index = Math.min(Math.max(0, Number(i) || 0), Math.max(0, eligible.length - 1));
  const sample = eligible[index];
  const preview = winbackEmail({ name: firstName(sample?.display_name), url: "#", unsubscribe: "#" });

  const numbers: [string, number, string?][] = [
    ["Emails sent", stats.sent],
    ["Delivered", stats.delivered, "Resend status"],
    ["Opened", stats.opened, "Resend open tracking; Apple Mail can overcount"],
    ["Clicked the button", stats.clicked],
    ["Came back to Peerpop", stats.returned, "Click, login or any action after the email (logins approximate)"],
    ["Completed all 3 details", stats.completed],
    [`Completed within ${WINBACK_SUCCESS_HOURS}h`, stats.completedIn72h, "Main success number"],
    ["Bounced / spam", stats.bounced],
    ["Failed to send", stats.failed],
  ];

  return (
    <>
      <div>
        <Link href="/admin" className="text-sm text-muted hover:underline">← Admin</Link>
        <h1 className="page-title mt-1 flex items-center gap-2"><Mail size={22} /> Email campaign: Group D</h1>
        <p className="mt-1 text-muted">One email, once, to creators missing Instagram/YouTube, category or city who have no requests waiting.</p>
      </div>

      <section className={`card flex flex-col gap-1 p-4 ${WINBACK_ON ? "border-success" : ""}`}>
        <p className="font-semibold">{WINBACK_ON ? "ON: sending every day at " + WINBACK_RUN_LABEL : "OFF: nothing will be sent until you approve"}</p>
        <p className="text-sm text-muted">No reminders and no second email. Anyone who turned emails off, or already got it, is skipped.</p>
      </section>

      <section className="card flex flex-col gap-3 p-5">
        <h2 className="text-lg font-bold">For your approval</h2>
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-sunken p-3">
            <dt className="text-xs font-medium text-muted">Eligible right now</dt>
            <dd className="text-2xl font-bold">{eligible.length.toLocaleString("en-IN")}</dd>
          </div>
          <div className="rounded-2xl bg-sunken p-3">
            <dt className="text-xs font-medium text-muted">Open collabs right now</dt>
            <dd className={`text-2xl font-bold ${open < WINBACK_MIN_OPEN_COLLABS ? "text-danger" : ""}`}>{open}</dd>
          </div>
        </dl>
        <ul className="list-disc pl-5 text-sm text-muted">
          <li>Left out because they turned off some Peerpop emails: {emailsOff}</li>
          <li>Already got this email: {already}</li>
          <li>Emailed by Peerpop in the last 24 hours (they get it on a later day): {waitingForQuiet}</li>
          <li>Re-checked live: anyone who has since completed their details or got a request is no longer counted.</li>
          <li>Emails go out only while at least {WINBACK_MIN_OPEN_COLLABS} collabs are open.</li>
        </ul>
        {WINBACK_ON && eligible.length - waitingForQuiet > 0 && (
          <div className="flex flex-col gap-2 rounded-2xl border border-brand p-3">
            <p className="text-sm">
              {now < Date.parse(WINBACK_TONIGHT) ? (
                <>Press once to send to everyone due now ({eligible.length - waitingForQuiet}). Resend holds the emails and delivers them at 10:00 PM IST.</>
              ) : (
                <>Press once to email everyone due now ({eligible.length - waitingForQuiet}) straight away, instead of 150 a day.</>
              )}{" "}
              Anyone emailed by Peerpop in the last 24 hours gets it at the 11:30 AM run instead.
            </p>
            <ScheduleButton count={eligible.length - waitingForQuiet} label={now < Date.parse(WINBACK_TONIGHT) ? WINBACK_TONIGHT_LABEL : "now"} />
          </div>
        )}
        <div className="rounded-2xl bg-sunken p-3 text-sm">
          <p><b>Schedule:</b> {WINBACK_DAILY} emails a day at {WINBACK_RUN_LABEL}, newest sign-ups first.</p>
          <p>
            <b>If approved now:</b> first batch {dayFormat.format(new Date(`${startDay}T00:00:00Z`))}, done in {days} day{days === 1 ? "" : "s"} (
            {days ? dayFormat.format(new Date(`${lastDay}T00:00:00Z`)) : "nothing to send"}).
          </p>
          <p className="text-muted">Regular Peerpop emails go out at 7:30 PM, so they never clash with this batch.</p>
        </div>
      </section>

      <section className="card flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-lg font-bold">Email preview</h2>
          {eligible.length > 1 && (
            <Link href={`/admin/campaign?i=${(index + 1) % eligible.length}`} className="btn-secondary btn-sm">Show another creator</Link>
          )}
        </div>
        {sample ? (
          <p className="text-sm">
            To: <b>{sample.display_name ?? "(no name)"}</b> · {sample.email} · missing {sample.missing.map((m) => FIELD_LABEL[m] ?? m).join(", ")}
          </p>
        ) : (
          <p className="text-sm text-muted">Nobody is eligible right now. Showing the &quot;Hey there&quot; version.</p>
        )}
        <p className="text-sm">Subject: <b>{WINBACK_SUBJECT}</b> · From: Peerpop &lt;hello@peerpop.in&gt;</p>
        <iframe title="Email preview" srcDoc={preview.html} sandbox="" className="h-[470px] w-full rounded-2xl border border-line bg-white" />
        <p className="text-sm text-muted">
          The button opens Peerpop ({SITE_URL.replace("https://", "")}), asks the creator to sign in if needed, shows the pop-up with only their missing details, then opens Collabs (after saving or skipping).
        </p>
        <TestButton />
      </section>

      <section className="card flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-lg font-bold">Results</h2>
          <RefreshButton />
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {numbers.map(([label, value, hint]) => (
            <div key={label} className="rounded-2xl bg-sunken p-3">
              <dt className="text-xs font-medium text-muted">{label}</dt>
              <dd className="text-2xl font-bold">{value.toLocaleString("en-IN")}</dd>
              {hint && <p className="text-xs text-muted">{hint}</p>}
            </div>
          ))}
        </dl>
        <p className="text-xs text-muted">Numbers update every day after the 11:30 AM run, or when you press Refresh numbers.</p>
      </section>
    </>
  );
}
