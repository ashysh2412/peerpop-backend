import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell, loadShell } from "@/components/app-shell";
import { BrandCollabsSoon } from "@/components/brand-collabs-soon";
import { RowsSkeleton } from "@/components/skeleton";
import { requireUser } from "@/lib/profile/data";

export const metadata: Metadata = { title: "Brands · Peerpop" };

/** Brand collabs for creators. Brands can't post yet, so for now it says what's coming. */
export default function BrandsPage() {
  return (
    <main className="page">
      <Suspense fallback={<RowsSkeleton />}>
        <Brands />
      </Suspense>
    </main>
  );
}

async function Brands() {
  const { supabase, user } = await requireUser("/brands");
  const shell = await loadShell(supabase, user);
  return (
    <AppShell shell={shell}>
      <BrandCollabsSoon heading="h1" />
    </AppShell>
  );
}
