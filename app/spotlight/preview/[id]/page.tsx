import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SpotlightEdition } from "@/components/spotlight-edition";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { getEditionForAdmin } from "@/lib/spotlight/editions";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Spotlight preview · Peerpop", robots: { index: false } };

/** Admin only: how a draft edition will look once published. Nothing is tracked or sent. */
export default function PreviewPage({ params }: PageProps<"/spotlight/preview/[id]">) {
  return (
    <main className="flex-1 bg-[#0c0c0c]">
      <Suspense fallback={<div className="min-h-[80vh] bg-[#0c0c0c]" />}>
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
      <div className="sticky top-0 z-20 flex items-center justify-center gap-3 bg-brand px-4 py-2 text-sm font-semibold text-ink">
        Preview only. Members can&apos;t see this yet.
        <Link href={`/admin/spotlight/${id}`} className="underline">
          Back to admin
        </Link>
      </div>
      <SpotlightEdition edition={edition} me={null} states={new Map()} preview />
    </>
  );
}
