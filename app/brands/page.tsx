import type { Metadata } from "next";
import { OpportunitiesTabs } from "@/components/opportunities-tabs";
import { Suspense } from "react";
import { AppShell, loadShell } from "@/components/app-shell";
import { BrandCollabsList } from "@/components/brand-collabs-list";
import { getOpenBrandCollabs } from "@/lib/brand-collabs/data";
import { RowsSkeleton } from "@/components/skeleton";
import { requireUser } from "@/lib/profile/data";
import { getCollabGaps } from "@/lib/collabs/ready";

export const metadata: Metadata = { title: "Brand Deals · Opportunities · Peerpop" };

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
  const [shell, collabs, missing] = await Promise.all([loadShell(supabase, user), getOpenBrandCollabs(supabase), getCollabGaps(supabase, user.id)]);
  return (
    <AppShell shell={shell}>
      <OpportunitiesTabs current="brands" />
      <BrandCollabsList collabs={collabs} now={currentTime()} missing={missing} heading="h2" title="Brand Deals on Peerpop" />
    </AppShell>
  );
}
