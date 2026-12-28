import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeading } from "@/components/auth-heading";
import { SiteFooter } from "@/components/site-footer";
import { safeNextPath } from "@/lib/auth/safe-next";
import { SignupChoices } from "./signup-choices";

export const metadata: Metadata = {
  title: "Join Peerpop",
  description: "Join Peerpop as a creator or a brand / agency. Free to join.",
};

/** "Join Peerpop": pick Creator or Brand / Agency, then Google or email. No form fields on this first screen. */
export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <>
      <main className="relative flex flex-1 items-start justify-center px-4 py-6 sm:items-center sm:py-16">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_40%_at_50%_0%,var(--glow-1),transparent)]" />
        <div className="card flex w-full max-w-md flex-col gap-5 p-6 shadow-xl sm:gap-6 sm:p-8">
          {/* The heading lives in SignupChoices, since it changes to "Verify your email" on the code step. */}
          <Suspense fallback={<AuthHeading title="Join Peerpop" />}>
            <SignupBody searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

async function SignupBody({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  const params = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const next = safeNextPath(first(params.next));
  // Ad and referral tags (utm_*, ref, source, fbclid…) ride along to the brand registration page.
  const carry: [string, string][] = [];
  for (const [key, value] of Object.entries(params)) {
    const v = first(value);
    if (v && key !== "as" && key !== "next") carry.push([key, v]);
  }
  return <SignupChoices initial={first(params.as) === "brand" || next === "/brand" ? "brand" : "creator"} next={next} carry={carry} />;
}
