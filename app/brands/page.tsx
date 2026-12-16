import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell, loadShell } from "@/components/app-shell";
import { BrandCollabsList } from "@/components/brand-collabs-list";
import { getOpenBrandCollabs } from "@/lib/brand-collabs/data";
import { RowsSkeleton } from "@/components/skeleton";
import { requireUser } from "@/lib/profile/data";

export const metadata: Metadata = { title: "Brands · Peerpop" };

/** Brand collabs for creators: what brands and agencies need, with "I'm in". */
function currentTime() {
  return Date.now();
}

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
  const [shell, collabs] = await Promise.all([loadShell(supabase, user), getOpenBrandCollabs(supabase)]);
  return (
    <AppShell shell={shell}>
      <BrandCollabsList collabs={collabs} now={currentTime()} heading="h1" />
    </AppShell>
  );
}
