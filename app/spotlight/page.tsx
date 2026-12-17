import type { Metadata } from "next";
import { Suspense } from "react";
import { EditionView } from "./view";

export const metadata: Metadata = {
  title: "Peerpop Spotlight · Peerpop",
  description: "Every Thursday, Peerpop Spotlight celebrates the craft behind great content.",
};

export default function SpotlightPage() {
  return (
    <main className="flex-1 bg-[#0c0c0c]">
      <Suspense fallback={<div className="min-h-[80vh] bg-[#0c0c0c]" />}>
        <EditionView number={null} />
      </Suspense>
    </main>
  );
}
