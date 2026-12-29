import type { Metadata } from "next";
import { Eye, LogOut } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { BrandProfileForm } from "@/components/brand-profile-form";
import { brandHref } from "@/components/brand-profile";
import { RowsSkeleton } from "@/components/skeleton";
import { redirect } from "next/navigation";
import { requireOrg } from "@/lib/brand-collabs/require";
import { hasOrgDetails } from "@/lib/org/data";

export const metadata: Metadata = { title: "Edit profile · Peerpop", robots: { index: false } };

/** Brand/agency Edit profile: logo, name, about, industry, city and links. */
export default function BrandProfilePage() {
  return (
    <main className="page mx-auto flex w-full max-w-[1100px] flex-col gap-6">
      <Suspense fallback={<RowsSkeleton count={3} />}>
        <BrandProfile />
      </Suspense>
    </main>
  );
}

async function BrandProfile() {
  const { user, org } = await requireOrg("/brand/profile");
  if (!hasOrgDetails(org)) redirect("/brand/details?next=/brand/profile");
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Edit profile</h1>
          <p className="mt-1 text-muted">This is what creators see when they open your page.</p>
        </div>
        {org.handle && (
          <Link href={brandHref(org)} className="btn-secondary btn-sm">
            <Eye size={15} /> See your page
          </Link>
        )}
      </div>
      <BrandProfileForm userId={user.id} brand={org} />
      <form action="/auth/signout" method="post" className="self-center">
        <button type="submit" className="btn-ghost btn-sm">
          <LogOut size={15} /> Log out
        </button>
      </form>
    </>
  );
}
