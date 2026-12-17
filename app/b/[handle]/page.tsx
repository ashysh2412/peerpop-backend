import type { Metadata } from "next";
import { BriefcaseBusiness, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppShell, loadViewer } from "@/components/app-shell";
import { BrandCollabsList } from "@/components/brand-collabs-list";
import { BrandHero } from "@/components/brand-profile";
import { RowsSkeleton } from "@/components/skeleton";
import { getOpenBrandCollabs } from "@/lib/brand-collabs/data";
import { getCollabGaps } from "@/lib/collabs/ready";
import { getBrandPage } from "@/lib/org/data";
import { requireUser } from "@/lib/profile/data";

export const metadata: Metadata = { title: "Brand · Peerpop", robots: { index: false } };

function currentTime() {
  return Date.now();
}

/** A brand's or agency's page: who they are, their links, and their open brand collabs. */
export default function BrandPublicPage({ params }: PageProps<"/b/[handle]">) {
  return (
    <main className="page">
      <Suspense fallback={<RowsSkeleton count={3} />}>
        <BrandPublic params={params} />
      </Suspense>
    </main>
  );
}

async function BrandPublic({ params }: Pick<PageProps<"/b/[handle]">, "params">) {
  const { handle } = await params;
  const { supabase, user } = await requireUser(`/b/${handle}`);
  const brand = await getBrandPage(supabase, handle);
  if (!brand) notFound();
  const isMe = brand.user_id === user.id;
  const viewer = await loadViewer(supabase, user);
  const isCreator = !viewer.brand;
  const [collabs, missing] = isCreator
    ? await Promise.all([getOpenBrandCollabs(supabase), getCollabGaps(supabase, user.id)])
    : [[], [] as string[]];
  const theirs = collabs.filter((c) => c.org_id === brand.user_id);
  const kind = brand.org_type === "agency" ? "agency" : "brand";

  return (
    <AppShell shell={viewer.shell} brand={viewer.brand}>
      <BrandHero
        brand={brand}
        actions={
          isMe ? (
            <>
              <Link href="/brand/profile" className="btn-secondary btn-sm">
                <Pencil size={15} /> Edit profile
              </Link>
              <Link href="/brand/new" className="btn-dark btn-sm">
                <Plus size={15} /> Post a brand collab
              </Link>
            </>
          ) : undefined
        }
      />
      {isMe && (
        <p className="rounded-2xl bg-brand-soft px-4 py-3 text-sm text-brand-ink">
          This is how creators see your page. They can tap through to it from your brand collabs.
        </p>
      )}
      {isCreator ? (
        theirs.length > 0 ? (
          <BrandCollabsList collabs={theirs} now={currentTime()} missing={missing} />
        ) : (
          <div className="empty">
            <BriefcaseBusiness size={22} className="text-muted" />
            <p className="font-semibold text-ink">No open brand collabs right now</p>
            <p className="text-sm">When this {kind} posts one, it shows up here and in your Brand Collabs tab.</p>
          </div>
        )
      ) : (
        <div className="card flex items-center gap-3 p-5 text-sm">
          <BriefcaseBusiness size={18} className="shrink-0 text-muted" />
          <span>
            {brand.open_collabs} open brand {brand.open_collabs === 1 ? "collab" : "collabs"}
            {isMe && (
              <>
                {" · "}
                <Link href="/brand?tab=brands" className="font-semibold underline">
                  See who&apos;s interested
                </Link>
              </>
            )}
          </span>
        </div>
      )}
    </AppShell>
  );
}
