import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { getEditionForAdmin } from "@/lib/spotlight/editions";
import { createClient } from "@/lib/supabase/server";
import { EditionPage } from "../../view";

function currentTime() {
  return Date.now();
}

export const metadata: Metadata = { title: "Spotlight preview · Peerpop", robots: { index: false } };

/** Admin only: how a draft edition will look once published. Nothing is tracked or sent. */
export default function PreviewPage({ params }: PageProps<"/spotlight/preview/[id]">) {
  return (
    <main className="page flex-1">
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <Preview params={params} />
      </Suspense>
    </main>
  );
}

async function Preview({ params }: { params: PageProps<"/spotlight/preview/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  if (!(await isConfirmedAdmin(await createClient()))) notFound();
  const edition = await getEditionForAdmin(id);
  if (!edition) notFound();
  return (
    <>
      <div className="flex items-center justify-center gap-3 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-ink">
        Preview only. Members can&apos;t see this yet.
        <Link href={`/admin/spotlight/${id}`} className="underline">
          Back to admin
        </Link>
      </div>
      <EditionPage edition={edition} archive={[]} me={null} now={currentTime()} preview />
    </>
  );
}
