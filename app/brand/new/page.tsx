import type { Metadata } from "next";
import { Suspense } from "react";
import { BrandCollabForm } from "@/components/brand-collab-form";
import { requireOrg } from "@/lib/brand-collabs/require";

export const metadata: Metadata = { title: "Post a brand collab · Peerpop", robots: { index: false } };

export default function NewBrandCollabPage() {
  return (
    <main className="page-narrow flex flex-col gap-6">
      <div>
        <h1 className="page-title">Post a brand collab</h1>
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
  await requireOrg("/brand/new");
  return <BrandCollabForm />;
}
