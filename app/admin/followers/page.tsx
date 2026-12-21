import type { Metadata } from "next";
import { BadgeCheck, ExternalLink, Trash2, Undo2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { FollowersBadge } from "@/components/creator-card";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { compactNumber } from "@/lib/format";
import { requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkFollowers } from "./actions";

export const metadata: Metadata = {
  title: "Check followers · Admin · Peerpop",
  robots: { index: false },
};

type Row = {
  id: string;
  user_id: string;
  platform: "instagram" | "youtube";
  handle: string | null;
  url: string | null;
  self_followers: number;
  checked_at: string | null;
  creator_profiles: { handle: string; display_name: string } | null;
};

const LIMIT = 100;

export default function FollowersPage({ searchParams }: PageProps<"/admin/followers">) {
  return (
    <main className="page flex flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <Followers searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Followers({ searchParams }: Pick<PageProps<"/admin/followers">, "searchParams">) {
  const { supabase } = await requireUser("/admin/followers");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const { show } = await searchParams;
  const done = show === "verified";
  const db = createAdminClient();
  const { data, error } = await db
    .from("platform_accounts")
    .select("id, user_id, platform, handle, url, self_followers, checked_at, creator_profiles(handle, display_name)")
    .eq("source", "self_reported")
    .not("self_followers", "is", null)
    .filter("checked_at", done ? "not.is" : "is", null)
    .order("self_followers", { ascending: false })
    .limit(LIMIT);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      <div>
        <BackLink href="/admin">Admin</BackLink>
        <h1 className="page-title">Check followers</h1>
        <p className="mt-1 text-muted">
          Members type their own follower numbers, so they show as <b>Unverified</b>. Open their Instagram, type the real number and tap{" "}
          <b>Mark verified</b>. If the number is fake, tap <b>Remove number</b> and they drop down the lists. If a member changes their number
          later, it goes back to Unverified by itself.
        </p>
      </div>

      <div className="flex gap-2">
        <Link href="/admin/followers" className={done ? "btn-secondary btn-sm" : "btn-dark btn-sm"}>
          To check
        </Link>
        <Link href="/admin/followers?show=verified" className={done ? "btn-dark btn-sm" : "btn-secondary btn-sm"}>
          Verified
        </Link>
      </div>

      {error ? (
        <p className="card border-brand bg-brand-soft p-4 text-sm">Run SQL 39 in Supabase first, then refresh this page.</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted">{done ? "Nobody verified yet." : "Nothing left to check."}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => (
            <li key={r.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-semibold">
                  <Link href={`/admin/users/${r.user_id}`} className="truncate hover:underline">
                    {r.creator_profiles?.display_name ?? "Member"}
                  </Link>
                  <FollowersBadge checked={!!r.checked_at} />
                </p>
                <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                  <span className="font-semibold text-ink">
                    {compactNumber(r.self_followers)} {r.platform === "youtube" ? "subs" : "followers"}
                  </span>
                  <span>on {r.platform === "youtube" ? "YouTube" : "Instagram"}</span>
                  {r.url && (
                    <a href={r.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 underline">
                      {r.handle ?? "Open"} <ExternalLink size={12} />
                    </a>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {done ? (
                  <form action={checkFollowers}>
                    <input type="hidden" name="account_id" value={r.id} />
                    <button name="do" value="unverify" className="btn-secondary btn-sm">
                      <Undo2 size={14} /> Undo
                    </button>
                  </form>
                ) : (
                  <form action={checkFollowers} className="flex items-center gap-2">
                    <input type="hidden" name="account_id" value={r.id} />
                    <input name="followers" defaultValue={String(r.self_followers)} aria-label="Real followers" className="input w-24" />
                    <button name="do" value="verify" className="btn-primary btn-sm">
                      <BadgeCheck size={14} /> Mark verified
                    </button>
                  </form>
                )}
                <form action={checkFollowers}>
                  <input type="hidden" name="account_id" value={r.id} />
                  <button name="do" value="clear" className="btn-secondary btn-sm">
                    <Trash2 size={14} /> Remove number
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
