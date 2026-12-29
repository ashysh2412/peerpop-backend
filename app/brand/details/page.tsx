import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BrandDetailsForm } from "@/components/brand-details-form";
import { requireOrg } from "@/lib/brand-collabs/require";
import { CITIES } from "@/lib/catalog";
import { INDUSTRIES } from "@/lib/org/catalog";
import { hasOrgDetails } from "@/lib/org/data";

export const metadata: Metadata = { title: "Your company details · Peerpop", robots: { index: false } };

/** Asked once, before a brand/agency's first brand collab (owner, 29 Dec): who they are, so creators can trust the deal. */
export default function BrandDetailsPage({ searchParams }: PageProps<"/brand/details">) {
  return (
    <main className="page-narrow flex flex-col gap-6">
      <div>
        <h1 className="page-title">Add your company details</h1>
        <p className="mt-1 text-muted">Creators see these on your brand deals. It takes a minute, and you only do it once.</p>
      </div>
      <div className="card p-5 sm:p-7">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <Details searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Details({ searchParams }: Pick<PageProps<"/brand/details">, "searchParams">) {
  const { org } = await requireOrg("/brand/details");
  const { next } = await searchParams;
  const to = typeof next === "string" && next.startsWith("/brand") && !next.startsWith("//") ? next : "/brand/new";
  if (hasOrgDetails(org)) redirect(to);
  return (
    <BrandDetailsForm
      next={to}
      orgType={org.org_type}
      cities={CITIES.map(([slug, name]) => [slug, name] as [string, string])}
      industries={INDUSTRIES.map(([slug, name]) => [slug, name] as [string, string])}
    />
  );
}
