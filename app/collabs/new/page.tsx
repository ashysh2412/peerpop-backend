import type { Metadata } from "next";
import { after } from "next/server";
import { Suspense } from "react";
import { CollabForm } from "@/components/collab-form";
import { getCollabGaps } from "@/lib/collabs/ready";
import { requireUser } from "@/lib/profile/data";
import { ensureProfile } from "@/lib/profile/ensure";
import { recordFormVisit } from "@/lib/collabs/track-visit";

export const metadata: Metadata = { title: "Post a project · Peerpop" };

export default function NewCollabPage() {
  return (
    <main className="page-narrow flex flex-col gap-6">
      <div>
        <h1 className="page-title">Post a project</h1>
        <p className="mt-1 text-muted">Choose a few options and we&apos;ll find you a collab partner.</p>
      </div>
      <div className="card p-5 sm:p-7">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <NewCollab />
        </Suspense>
      </div>
    </main>
  );
}

async function NewCollab() {
  const { supabase, user } = await requireUser("/collabs/new");
  const { profile } = await ensureProfile(supabase, user);
  const missing = await getCollabGaps(supabase, user.id);
  after(() => recordFormVisit(user.id).catch(() => {}));
  return <CollabForm city={profile.city_slug} missing={missing} />;
}
