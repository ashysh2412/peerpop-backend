import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { CITIES } from "@/lib/catalog";
import { getOwnOrganisation } from "@/lib/org/data";
import { INDUSTRIES, cleanSource } from "@/lib/org/catalog";
import { getProfileById } from "@/lib/profile/data";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/supabase/session";
import { JoinForm } from "./join-form";

export const metadata: Metadata = {
  title: "Register your brand or agency · Peerpop",
  description: "Find creators on Peerpop. Register your brand or agency in a minute. It's free.",
};

/** The brand / agency registration page, for ads: peerpop.in/brands/join (add ?utm_source=… to see where people came from). */
export default function BrandJoinPage({ searchParams }: PageProps<"/brands/join">) {
  return (
    <>
      <main className="relative flex flex-1 items-start justify-center px-4 py-8 sm:py-14">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_40%_at_50%_0%,var(--glow-1),transparent)]" />
        <div className="card flex w-full max-w-lg flex-col gap-6 p-5 shadow-xl sm:p-8">
          <div className="text-center">
            <span className="mx-auto mb-3 inline-flex rounded-full bg-ink px-3 py-1 text-xs font-bold tracking-wide text-brand">FOR BRANDS &amp; AGENCIES</span>
            <h1 className="text-2xl font-semibold tracking-tight">Find creators on Peerpop</h1>
            <p className="mt-2 text-muted">Register in a minute. It&apos;s free.</p>
          </div>
          <Suspense>
            <Body searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

async function Body({ searchParams }: Pick<PageProps<"/brands/join">, "searchParams">) {
  const params = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const source = cleanSource(first(params.utm_source) ?? first(params.source) ?? first(params.ref));
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);

  if (user) {
    // Already registered: the form sends them to their welcome page. (Not a redirect here: this page
    // re-renders right after registering, and the form must stay to offer "Create a password".)
    if (await getOwnOrganisation(supabase, user.id)) return <JoinForm source={source} signedInEmail={user.email ?? null} registered cities={[]} industries={[]} />;
    if (await getProfileById(supabase, user.id)) {
      return (
        <div className="flex flex-col gap-3 text-center">
          <p className="font-semibold">You&apos;re logged in as a creator.</p>
          <p className="text-sm text-muted">To register a brand or agency, log out and register with a different email.</p>
          <form action="/auth/signout" method="post">
            <button type="submit" className="btn-dark h-12 w-full text-base">
              Log out
            </button>
          </form>
          <Link href="/home" className="text-sm font-semibold text-muted hover:text-ink">
            Back to Peerpop
          </Link>
        </div>
      );
    }
  }

  return (
    <JoinForm
      source={source}
      signedInEmail={user?.email ?? null}
      cities={CITIES.map(([slug, name]) => [slug, name] as [string, string])}
      industries={INDUSTRIES.map(([slug, name]) => [slug, name] as [string, string])}
    />
  );
}
