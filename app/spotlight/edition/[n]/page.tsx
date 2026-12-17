import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { editionLabel } from "@/lib/spotlight/rules";
import { EditionView } from "../../view";

export async function generateMetadata({ params }: PageProps<"/spotlight/edition/[n]">): Promise<Metadata> {
  const { n } = await params;
  return { title: `Peerpop Spotlight · Edition ${editionLabel(Number(n) || null)} · Peerpop` };
}

export default function EditionPage({ params }: PageProps<"/spotlight/edition/[n]">) {
  return (
    <main className="page flex-1">
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <Edition params={params} />
      </Suspense>
    </main>
  );
}

async function Edition({ params }: { params: PageProps<"/spotlight/edition/[n]">["params"] }) {
  const { n } = await params;
  if (!/^\d{1,4}$/.test(n)) notFound();
  return <EditionView number={Number(n)} />;
}
