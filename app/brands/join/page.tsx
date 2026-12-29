import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { getOwnOrganisation } from "@/lib/org/data";
import { getProfileById } from "@/lib/profile/data";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Join Peerpop as a brand or agency",
  description: "Find creators on Peerpop. Join as a brand or agency in a minute. It's free.",
};

/**
 * The brand ad link (peerpop.in/brands/join?utm_source=…). Joining now happens on /signup with
 * Brand / Agency picked; this keeps old links and ads working and carries their tags along.
 */
export default function BrandJoinPage({ searchParams }: PageProps<"/brands/join">) {
  return (
    <Suspense>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ searchParams }: Pick<PageProps<"/brands/join">, "searchParams">) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);

  if (user) {
    if (await getOwnOrganisation(supabase, user.id)) redirect("/brand");
    if (await getProfileById(supabase, user.id)) {
      return (
        <>
          <main className="flex flex-1 items-start justify-center px-4 py-8 sm:py-14">
            <div className="card flex w-full max-w-md flex-col gap-3 p-6 text-center shadow-xl">
              <p className="font-semibold">You&apos;re logged in as a creator.</p>
              <p className="text-sm text-muted">To join as a brand or agency, log out and join with a different email.</p>
              <form action="/auth/signout" method="post">
                <button type="submit" className="btn-dark h-12 w-full text-base">
                  Log out
                </button>
              </form>
              <Link href="/home" className="text-sm font-semibold text-muted hover:text-ink">
                Back to Peerpop
              </Link>
            </div>
          </main>
          <SiteFooter />
        </>
      );
    }
    // Logged in with neither (for example an earlier code): make them a brand account.
    redirect("/auth/brand");
  }

  const q = new URLSearchParams({ as: "brand" });
  for (const [key, value] of Object.entries(params)) {
    const v = Array.isArray(value) ? value[0] : value;
    if (v && key !== "as") q.set(key, v);
  }
  redirect(`/signup?${q.toString()}`);
}
