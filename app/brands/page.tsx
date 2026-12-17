import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppShell, loadShell } from "@/components/app-shell";
import { BrandCollabsList } from "@/components/brand-collabs-list";
import { getOpenBrandCollabs } from "@/lib/brand-collabs/data";
import { RowsSkeleton } from "@/components/skeleton";
import { requireUser } from "@/lib/profile/data";
import { getCollabGaps } from "@/lib/collabs/ready";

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
  const [shell, collabs, missing] = await Promise.all([loadShell(supabase, user), getOpenBrandCollabs(supabase), getCollabGaps(supabase, user.id)]);
  return (
    <AppShell shell={shell}>
      {/* Same tabs as the Collabs page, so phones can move between them (laptops use the top menu). */}
      <nav className="tabs self-start border border-line bg-card! lg:hidden">
        <Link href="/collabs" className="tab">
          Browse
        </Link>
        <Link href="/collabs?mine=1" className="tab">
          My collabs
        </Link>
        <span className="tab bg-brand font-semibold text-ink" aria-current="page">
          Brand Collabs
        </span>
      </nav>
      <BrandCollabsList collabs={collabs} now={currentTime()} missing={missing} heading="h1" />
    </AppShell>
  );
}
