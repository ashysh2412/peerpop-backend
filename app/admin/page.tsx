import type { Metadata } from "next";
import { BadgeCheck, Newspaper, Camera, Download, Lightbulb, Flag, Globe, HeartHandshake, Mail, MessageCircle, Search, Star, BriefcaseBusiness, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment, Suspense } from "react";
import { RowsSkeleton } from "@/components/skeleton";
import { updatedLabel } from "@/components/youtube-stats";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { PROFILE_STEPS } from "@/lib/admin/completeness";
import { getAdminOverview } from "@/lib/admin/data";
import { missedWelcomes } from "@/lib/admin/missed-welcome";
import { after } from "next/server";
import { welcomeNewMember } from "@/lib/jodi/auto";
import { CITIES, labelFor } from "@/lib/catalog";
import { CountBadge } from "@/components/count-badge";
import { requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Admin · Peerpop", robots: { index: false } };

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function currentTime() {
  return Date.now();
}

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="page flex flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <Admin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Admin({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const { supabase } = await requireUser("/admin");
  // Anyone else gets a plain "not found", so the page doesn't advertise itself.
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().toLowerCase() : "";
  const now = currentTime();
  const [{ users, totals }, { count: openReports }] = await Promise.all([
    getAdminOverview(now),
    createAdminClient().from("reports").select("id", { count: "exact", head: true }).is("resolved_at", null),
  ]);
  const missed = await missedWelcomes(users, now).catch((err) => {
    console.error("missed welcomes", err);
    return null;
  });
  // Fully automatic: anyone the check finds gets their welcome now, no tap needed.
  if (missed?.length) {
    const ids = missed.map((u) => u.id);
    after(async () => {
      for (const id of ids) await welcomeNewMember(id, now).catch((err) => console.error("missed welcome", err));
    });
  }
  const shown = query ? users.filter((u) => [u.name, u.email, u.handle, u.city].some((v) => v?.toLowerCase().includes(query))) : users;

  const stats: [string, number][] = [
    ["Total users", totals.users],
    ["Joined today", totals.today],
    ["Last 7 days", totals.week],
    ["Last 30 days", totals.month],
    ["Posts", totals.posts],
    ["Collabs", totals.collabs],
    ["Groups", totals.groups],
    ["Messages", totals.messages],
    ["Connections", totals.connections],
  ];

  return (
    <>
      <div className="flex flex-wrap items-end gap-4">
        <div className="mr-auto">
          <h1 className="page-title">Admin</h1>
          <p className="mt-1 text-muted">Who has joined Peerpop and what they&apos;re doing. Click a name to see their whole profile. Only you can see this page.</p>
        </div>
        <Link href="/admin/creators" className="btn-primary">
          <Users size={16} /> All creators
        </Link>
        <Link href="/admin/creators?list=shortlist" className="btn-secondary">
          <Star size={16} /> Shortlist
        </Link>
        <Link href="/admin/insights" className="btn-primary">
          <Lightbulb size={16} /> Insights
        </Link>
        <Link href="/admin/reports" className="btn-secondary">
          <Flag size={16} /> Reports<CountBadge count={openReports} />
        </Link>
        <Link href="/admin/broadcast" className="btn-secondary">
          <MessageCircle size={16} /> Message members
        </Link>
        <Link href="/admin/campaign" className="btn-secondary">
          <Mail size={16} /> Email campaign
        </Link>
        <Link href="/admin/emails" className="btn-secondary">
          <Mail size={16} /> Welcome &amp; weekly emails
        </Link>
        <Link href="/admin/jodi" className="btn-secondary">
          <HeartHandshake size={16} /> Auto Jodi
        </Link>
        <Link href="/admin/spotlight" className="btn-secondary">
          <Star size={16} /> Peerpop Spotlight
        </Link>
        <Link href="/admin/followers" className="btn-secondary">
          <BadgeCheck size={16} /> Check followers
        </Link>
        <Link href="/admin/news" className="btn-secondary">
          <Newspaper size={16} /> Creator News
        </Link>
        <Link href="/admin/website" className="btn-secondary">
          <Globe size={16} /> Website creators
        </Link>
        <Link href="/admin/brands" className="btn-secondary">
          <BriefcaseBusiness size={16} /> Brands &amp; agencies
        </Link>
        <Link href="/admin/instagram" className="btn-primary">
          <Camera size={16} /> Instagram posts
        </Link>
        <a href="/admin/users.csv" className="btn-secondary">
          <Download size={16} /> Download as spreadsheet
        </a>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(([label, value]) => (
          <div key={label} className="card p-4">
            <dt className="text-xs font-medium text-muted">{label}</dt>
            <dd className="text-2xl font-bold">{value.toLocaleString("en-IN")}</dd>
          </div>
        ))}
      </dl>

      <section className="card flex flex-wrap items-center gap-3 p-4">
        <MessageCircle size={18} className="text-muted" />
        <div className="mr-auto">
          <h2 className="font-semibold">Welcome chat check</h2>
          {missed === null ? (
            <p className="text-sm text-muted">Couldn&apos;t check right now. Refresh the page.</p>
          ) : missed.length === 0 ? (
            <p className="text-sm font-semibold text-success">Every new member from the last 7 days got the Peerpop welcome chat.</p>
          ) : (
            <p className="text-sm">
              <span className="font-semibold text-danger">{missed.length === 1 ? "1 new member had" : `${missed.length} new members had`} no welcome chat. Sending it automatically now:</span>{" "}
              {missed.map((u, i) => (
                <Fragment key={u.id}>
                  {i > 0 && ", "}
                  <Link href={`/admin/users/${u.id}`} className="hover:underline">
                    {u.name ?? u.handle}
                  </Link>
                </Fragment>
              ))}
            </p>
          )}
        </div>
      </section>

      <section className="card overflow-hidden">
        <form className="flex items-center gap-2 border-b border-line p-3">
          <Search size={17} className="ml-1 text-muted" />
          <input name="q" defaultValue={query} placeholder="Search by name, email or city" className="h-9 flex-1 bg-transparent text-sm outline-none" />
          {query && (
            <Link href="/admin" className="btn-ghost btn-sm">
              Clear
            </Link>
          )}
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left text-sm">
            <thead className="bg-sunken text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Name</th>
                <th className="px-4 py-2.5 font-semibold">Profile</th>
                <th className="px-4 py-2.5 font-semibold">Email</th>
                <th className="px-4 py-2.5 font-semibold">City</th>
                <th className="px-4 py-2.5 font-semibold">Joined</th>
                <th className="px-4 py-2.5 font-semibold">Last login</th>
                <th className="px-4 py-2.5 font-semibold">Signs in with</th>
                <th className="px-4 py-2.5 text-right font-semibold">Posts</th>
                <th className="px-4 py-2.5 text-right font-semibold">Connections</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/users/${u.id}`} className="font-semibold hover:underline">
                      {u.name ?? <span className="font-normal text-muted">No profile yet</span>}
                    </Link>
                    {u.isPrivate && <span className="chip ml-2 py-0.5 text-xs">Private</span>}
                  </td>
                  <td className="px-4 py-3">
                    {u.gaps.length === 0 ? (
                      <span className="font-semibold text-success">Complete</span>
                    ) : u.gaps[0] === "Profile" ? (
                      <span className="text-muted">Not started</span>
                    ) : (
                      <span title={`Missing: ${u.gaps.join(", ")}`}>
                        {PROFILE_STEPS - u.gaps.length}/{PROFILE_STEPS}
                        <span className="ml-2 text-xs text-muted">needs {u.gaps.join(", ")}</span>
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">{u.city ? labelFor(CITIES, u.city) : "–"}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{dateFormat.format(new Date(u.joined))}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{u.lastSeen ? updatedLabel(u.lastSeen, now) : "Never"}</td>
                  <td className="px-4 py-3 capitalize">{u.method}</td>
                  <td className="px-4 py-3 text-right">{u.posts}</td>
                  <td className="px-4 py-3 text-right">{u.connections}</td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-muted">
                    {query ? "Nobody matches that search." : "Nobody has joined yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
