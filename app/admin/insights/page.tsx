import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { InsightsView } from "@/components/admin-insights";
import { getInsights } from "@/lib/admin/insights-data";
import { requireUser } from "@/lib/profile/data";

export const metadata: Metadata = { title: "Insights · Admin · Peerpop", robots: { index: false } };

function currentTime() {
  return Date.now();
}

export default function InsightsPage() {
  return (
    <main className="page flex max-w-3xl flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <InsightsPageBody />
      </Suspense>
    </main>
  );
}

async function InsightsPageBody() {
  const { supabase } = await requireUser("/admin/insights");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  return <InsightsView data={await getInsights(currentTime())} />;
}
