import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CardsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { pickRecipients } from "@/lib/admin/broadcast";
import { getAdminOverview } from "@/lib/admin/data";
import { requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { BASICS_REMINDER_ON, planBasicsReminders } from "@/lib/admin/basics-reminder";
import { officialSender } from "@/lib/admin/official";
import { BroadcastForm } from "./form";

export const metadata: Metadata = { title: "Message members · Admin · Peerpop", robots: { index: false } };
// Emails for a big send go out one by one after the page answers.
export const maxDuration = 300;

function currentTime() {
  return Date.now();
}

export default function BroadcastPage() {
  return (
    <main className="page flex max-w-2xl flex-col gap-6">
      <Suspense fallback={<CardsSkeleton />}>
        <Broadcast />
      </Suspense>
    </main>
  );
}

async function Broadcast() {
  const { supabase } = await requireUser("/admin/broadcast");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const [official, { users }] = await Promise.all([officialSender(createAdminClient()), getAdminOverview(currentTime())]);
  const due = (await planBasicsReminders(currentTime())).people.length;
  const fresh = official.id ? pickRecipients(users, "new", official.id, official.blocked, official.messaged) : [];
  const basics = official.id ? pickRecipients(users, "basics", official.id, official.blocked) : [];
  const incomplete = official.id ? pickRecipients(users, "incomplete", official.id, official.blocked) : [];
  const everyone = official.id ? pickRecipients(users, "everyone", official.id, official.blocked) : [];

  return (
    <>
      <div>
        <BackLink href="/admin">Admin</BackLink>
        <h1 className="page-title">Message members</h1>
        <p className="mt-1 text-muted">
          Write once. Each creator gets it as a personal chat from the Peerpop account, and can reply to you there. New members with an incomplete
          profile also get the welcome below automatically, on the evening they join (every evening at 7:30 PM, for anyone who joined by about 4:30 PM; later sign-ups get it the next evening).
        </p>
        <p className="mt-2 text-muted">
          City and niche reminder: {BASICS_REMINDER_ON ? "on" : "off"}. Members missing their city or niche get it once, 3 days after joining, at 7:30 PM.{" "}
          {official.id ? `${due} due tonight.` : ""}
        </p>
      </div>
      {official.id ? (
        <BroadcastForm
          counts={{ new: fresh.length, basics: basics.length, incomplete: incomplete.length, everyone: everyone.length }}
          sampleName={(fresh[0] ?? incomplete[0] ?? everyone[0])?.name ?? "Asha"}
        />
      ) : (
        <p className="card p-5">No official Peerpop account is set up yet.</p>
      )}
    </>
  );
}
