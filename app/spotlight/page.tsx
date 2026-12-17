import type { Metadata } from "next";
import { Suspense } from "react";
import { EditionView } from "./view";

export const metadata: Metadata = {
  title: "Peerpop Spotlight · Peerpop",
  description: "Every Thursday, Peerpop Spotlight celebrates the craft behind great content.",
};

export default function SpotlightPage() {
  return (
    <main className="page flex-1">
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <EditionView number={null} />
      </Suspense>
    </main>
  );
}
