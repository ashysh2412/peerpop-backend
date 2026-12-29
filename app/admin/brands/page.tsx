import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { CITIES, labelFor } from "@/lib/catalog";
import { type FunnelCounts, getOrgAdmin } from "@/lib/org/admin";
import { INDUSTRIES, orgTypeLabel } from "@/lib/org/catalog";
import { requireUser } from "@/lib/profile/data";

export const metadata: Metadata = { title: "Brands & agencies · Admin · Peerpop", robots: { index: false } };

const dayFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function currentTime() {
  return Date.now();
}

export default function AdminBrandsPage() {
  return (
    <main className="page flex max-w-5xl flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <Brands />
      </Suspense>
    </main>
  );
}

function Stat({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <div className="card p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
      {sub && <dd className="mt-0.5 text-xs text-muted">{sub}</dd>}
    </div>
  );
}

function FunnelRow({ label, f }: { label: string; f: FunnelCounts }) {
  return (
    <tr className="border-t border-line">
      <th className="py-2 pr-3 text-left font-semibold">{label}</th>
      {[f.opened, f.started, f.codeSent, f.completed, f.abandoned].map((n, i) => (
        <td key={i} className="py-2 pr-3 text-right tabular-nums">
          {n}
        </td>
      ))}
    </tr>
  );
}

async function Brands() {
  const { supabase } = await requireUser("/admin/brands");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const data = await getOrgAdmin(currentTime());
  if (!data) {
    return (
      <section className="card flex flex-col gap-2 p-5">
        <h1 className="page-title">Brands &amp; agencies</h1>
        <p className="text-danger">This page needs SQL 30 (brand and agency accounts). Run it in Supabase, then refresh.</p>
      </section>
    );
  }
  const { orgs, totals, funnel30, funnelAll } = data;

  return (
    <>
      <div className="flex flex-wrap items-end gap-4">
        <div className="mr-auto">
          <h1 className="page-title">Brands &amp; agencies</h1>
          <p className="mt-1 text-muted">Brand and agency sign-ups, counted apart from creators. Registration link: peerpop.in/brands/join</p>
        </div>
        <Link href="/admin" className="btn-secondary">
          Back to Admin
        </Link>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Brand registrations" value={totals.brands} sub={`${totals.brandsWeek} in the last 7 days`} />
        <Stat label="Agency registrations" value={totals.agencies} sub={`${totals.agenciesWeek} in the last 7 days`} />
        <Stat label="Returning brands" value={totals.returningBrands} sub="came back on a later day" />
        <Stat label="Returning agencies" value={totals.returningAgencies} sub="came back on a later day" />
      </dl>

      <section className="card overflow-x-auto p-5">
        <h2 className="text-lg font-semibold">Registration page, last 30 days</h2>
        <p className="mt-1 text-sm text-muted">Each visit to the registration page counts once per step. Abandoned = started filling the form but didn&apos;t finish.</p>
        <table className="mt-3 w-full min-w-[520px] text-sm">
          <thead>
            <tr className="text-right text-muted">
              <th />
              <th className="pr-3 font-medium">Opened</th>
              <th className="pr-3 font-medium">Started</th>
              <th className="pr-3 font-medium">Got code</th>
              <th className="pr-3 font-medium">Completed</th>
              <th className="pr-3 font-medium">Abandoned</th>
            </tr>
          </thead>
          <tbody>
            <FunnelRow label="Everyone" f={funnel30.all} />
            <FunnelRow label="Brands" f={funnel30.brand} />
            <FunnelRow label="Agencies" f={funnel30.agency} />
            <FunnelRow label="All time" f={funnelAll} />
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">&quot;Opened&quot; visits haven&apos;t picked Brand or Agency yet, so they only show under Everyone.</p>
      </section>

      <section className="card overflow-x-auto p-5">
        <h2 className="text-lg font-semibold">Registered ({orgs.length})</h2>
        {orgs.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No brands or agencies yet.</p>
        ) : (
          <table className="mt-3 w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="pr-3 font-medium">Name</th>
                <th className="pr-3 font-medium">Type</th>
                <th className="pr-3 font-medium">Contact</th>
                <th className="pr-3 font-medium">Industry · City</th>
                <th className="pr-3 font-medium">Website / Instagram</th>
                <th className="pr-3 font-medium">Joined</th>
                <th className="pr-3 font-medium">Last visit</th>
              </tr>
            </thead>
            <tbody>
              {orgs.map((o) => (
                <tr key={o.user_id} className="border-t border-line align-top">
                  <td className="py-2 pr-3 font-semibold">{o.org_name ?? <span className="font-normal text-muted">Details not added yet</span>}</td>
                  <td className="py-2 pr-3">{orgTypeLabel(o.org_type)}</td>
                  <td className="py-2 pr-3">
                    {o.contact_name}
                    <span className="block text-xs text-muted">{o.email}</span>
                  </td>
                  <td className="py-2 pr-3">
                    {labelFor(INDUSTRIES, o.industry)} · {labelFor(CITIES, o.city_slug)}
                  </td>
                  <td className="py-2 pr-3">
                    {o.website_url && (
                      <a href={o.website_url} target="_blank" rel="noopener noreferrer nofollow" className="block font-medium underline">
                        {o.website_url.replace(/^https?:\/\//, "")}
                      </a>
                    )}
                    {o.instagram_handle && (
                      <a href={`https://www.instagram.com/${o.instagram_handle}/`} target="_blank" rel="noopener noreferrer nofollow" className="block font-medium underline">
                        @{o.instagram_handle}
                      </a>
                    )}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap">{dayFormat.format(new Date(o.created_at))}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">
                    {o.lastVisit ? dayFormat.format(new Date(`${o.lastVisit}T00:00:00+05:30`)) : "—"}
                    {o.returning && <span className="block text-xs text-success">returning</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
