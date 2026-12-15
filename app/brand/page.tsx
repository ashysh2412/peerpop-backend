import type { Metadata } from "next";
import { Check } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RowsSkeleton } from "@/components/skeleton";
import { CITIES, labelFor } from "@/lib/catalog";
import { getOwnOrganisation } from "@/lib/org/data";
import { INDUSTRIES, orgTypeLabel } from "@/lib/org/catalog";
import { getProfileById, requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Welcome · Peerpop for brands", robots: { index: false } };

function today() {
  // The day in India, for counting returning brands and agencies.
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

/** Where brand and agency logins land, for now: a short welcome. */
export default function BrandWelcomePage() {
  return (
    <main className="relative flex flex-1 items-start justify-center px-4 py-8 sm:py-14">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_40%_at_50%_0%,var(--glow-1),transparent)]" />
      <Suspense fallback={<RowsSkeleton count={3} />}>
        <Welcome />
      </Suspense>
    </main>
  );
}

async function Welcome() {
  const { supabase, user } = await requireUser("/brand");
  const org = await getOwnOrganisation(supabase, user.id);
  if (!org) {
    // Creators go to their Home; a login with neither finishes registering.
    redirect((await getProfileById(supabase, user.id)) ? "/home" : "/brands/join");
  }
  // One row per day they open Peerpop, so Admin can count returning brands and agencies.
  await createAdminClient()
    .from("organisation_visits")
    .upsert({ user_id: user.id, day: today() }, { onConflict: "user_id,day", ignoreDuplicates: true })
    .then(({ error }) => error && console.error("brand visit", error));

  const kind = orgTypeLabel(org.org_type);
  const first = org.contact_name.split(" ")[0];
  const details = [user.email, labelFor(INDUSTRIES, org.industry), labelFor(CITIES, org.city_slug)].filter(Boolean).join(" · ");
  const steps = [
    { icon: <Check size={15} strokeWidth={3} />, title: "Account created", text: details },
    { icon: "2", title: `${kind} tools are coming soon`, text: `Soon you'll be able to post collabs and find the right creators for your ${kind.toLowerCase()}.` },
    { icon: "3", title: "We'll let you know", text: "Log in any time to see what's new." },
  ];

  return (
    <section className="card flex w-full max-w-lg flex-col gap-6 p-6 text-center shadow-xl sm:p-8">
      <span className="mx-auto inline-flex rounded-full bg-ink px-3 py-1 text-xs font-bold tracking-wide text-brand">{kind.toUpperCase()} ACCOUNT</span>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome to Peerpop, {org.org_name}! 🎉</h1>
        <p className="mt-2 text-muted">Your account is ready, {first}.</p>
      </div>
      <ol className="flex flex-col gap-4 text-left">
        {steps.map((s) => (
          <li key={s.title} className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-ink">{s.icon}</span>
            <span>
              <span className="block font-semibold">{s.title}</span>
              <span className="block text-sm text-muted">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted">
        Questions? Write to{" "}
        <a href="mailto:hello@peerpop.in" className="font-semibold text-ink hover:underline">
          hello@peerpop.in
        </a>
      </p>
      <form action="/auth/signout" method="post">
        <button type="submit" className="text-sm font-medium text-muted hover:text-ink">
          Log out
        </button>
      </form>
    </section>
  );
}
