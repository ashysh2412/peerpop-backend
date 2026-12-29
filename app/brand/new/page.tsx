import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandCollabForm } from "@/components/brand-collab-form";
import { redirect } from "next/navigation";
import { requireOrg } from "@/lib/brand-collabs/require";
import { hasOrgDetails } from "@/lib/org/data";

export const metadata: Metadata = { title: "Post a brand deal · Peerpop", robots: { index: false } };

export default function NewBrandCollabPage() {
  return (
    <main className="page-narrow flex flex-col gap-6">
      <div>
        <h1 className="page-title">Post a brand deal</h1>
        <p className="mt-1 text-muted">Tell creators what you need. Interested creators will apply.</p>
      </div>
      <div className="card p-5 sm:p-7">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <NewBrandCollab />
        </Suspense>
      </div>
    </main>
  );
}

async function NewBrandCollab() {
  const { org } = await requireOrg("/brand/new");
  // Company details first (owner, 29 Dec): brands get in with just Google or email.
  if (!hasOrgDetails(org)) redirect("/brand/details?next=/brand/new");
  return <BrandCollabForm />;
}
