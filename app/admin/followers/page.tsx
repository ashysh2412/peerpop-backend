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
  self_followers: number | null;
  checked_at: string | null;
  creator_profiles: { handle: string; display_name: string } | null;
};

const LIMIT = 100;
const MISSING_LIMIT = 300;

/** Instagram link for a row: the saved link, or one built from the username. */
function instagramLink(r: Pick<Row, "handle" | "url">) {
  if (r.url) return r.url;
  const name = (r.handle ?? "").trim().replace(/^@/, "");
  return name ? `https://www.instagram.com/${encodeURIComponent(name)}` : null;
}

export default function FollowersPage({
  searchParams,
}: PageProps<"/admin/followers">) {
  return (
    <main className="page flex flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <Followers searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Followers({
  searchParams,
}: Pick<PageProps<"/admin/followers">, "searchParams">) {
  const { supabase } = await requireUser("/admin/followers");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const { show } = await searchParams;
  const view =
    show === "verified" ? "verified" : show === "missing" ? "missing" : "check";
  const done = view === "verified";
  const db = createAdminClient();
  const select =
    "id, user_id, platform, handle, url, self_followers, checked_at, creator_profiles(handle, display_name)";
  const { data, error, count } =
    view === "missing"
      ? // Instagram added, but no follower number (never typed, typed 0, or removed by an admin).
        await db
          .from("platform_accounts")
          .select(select, { count: "exact" })
          .eq("source", "self_reported")
          .eq("platform", "instagram")
          .not("handle", "is", null)
          .neq("handle", "")
          .or("self_followers.is.null,self_followers.eq.0")
          .limit(MISSING_LIMIT)
      : await db
          .from("platform_accounts")
          .select(select)
          .eq("source", "self_reported")
          .not("self_followers", "is", null)
          .filter("checked_at", done ? "not.is" : "is", null)
          .order("self_followers", { ascending: false })
          .limit(LIMIT);
  const rows = (data ?? []) as unknown as Row[];
  if (view === "missing") {
    rows.sort((a, b) =>
      (a.creator_profiles?.display_name ?? "").localeCompare(
        b.creator_profiles?.display_name ?? "",
      ),
    );
  }
  const tab = (v: typeof view) =>
    view === v ? "btn-dark btn-sm" : "btn-secondary btn-sm";

  return (
    <>
      <div>
        <BackLink href="/admin">Admin</BackLink>
        <h1 className="page-title">Check followers</h1>
        <p className="mt-1 text-muted">
          Members type their own follower numbers, so they show as{" "}
          <b>Unverified</b>. Open their Instagram, type the real number and tap{" "}
          <b>Mark verified</b>. If the number is fake, tap <b>Remove number</b>{" "}
          and they drop down the lists. If a member changes their number later,
          it goes back to Unverified by itself.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/admin/followers" className={tab("check")}>
          To check
        </Link>
        <Link href="/admin/followers?show=missing" className={tab("missing")}>
          No follower number
        </Link>
        <Link href="/admin/followers?show=verified" className={tab("verified")}>
          Verified
        </Link>
      </div>

      {view === "missing" && !error && (
        <p className="text-sm text-muted">
          <b className="text-ink">{count ?? rows.length}</b> members added their
          Instagram but no follower number, so they sit low in Find creators.
          Open their Instagram, type the real number (like 12000 or 12K) and tap{" "}
          <b>Mark verified</b>. They leave this list and move up by themselves.
          Skip anyone whose number you removed on purpose.
        </p>
      )}

      {error ? (
        <p className="card border-brand bg-brand-soft p-4 text-sm">
          Run SQL 39 in Supabase first, then refresh this page.
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted">
          {done
            ? "Nobody verified yet."
            : view === "missing"
              ? "Everyone with an Instagram has a follower number."
              : "Nothing left to check."}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => {
            const link = r.platform === "instagram" ? instagramLink(r) : r.url;
            return (
              <li
                key={r.id}
                className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-semibold">
                    <Link
                      href={`/admin/users/${r.user_id}`}
                      className="truncate hover:underline"
                    >
                      {r.creator_profiles?.display_name ?? "Member"}
                    </Link>
                    {view !== "missing" && (
                      <FollowersBadge checked={!!r.checked_at} />
                    )}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                    {view === "missing" ? (
                      <span>No number on Instagram</span>
                    ) : (
                      <>
                        <span className="font-semibold text-ink">
                          {compactNumber(r.self_followers ?? 0)}{" "}
                          {r.platform === "youtube" ? "subs" : "followers"}
                        </span>
                        <span>
                          on{" "}
                          {r.platform === "youtube" ? "YouTube" : "Instagram"}
                        </span>
                      </>
                    )}
                    {link && (
                      <a
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 underline"
                      >
                        {r.handle?.trim() || "Open"} <ExternalLink size={12} />
                      </a>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {done ? (
                    <form action={checkFollowers}>
                      <input type="hidden" name="account_id" value={r.id} />
                      <button
                        name="do"
                        value="unverify"
                        className="btn-secondary btn-sm"
                      >
                        <Undo2 size={14} /> Undo
                      </button>
                    </form>
                  ) : (
                    <form
                      action={checkFollowers}
                      className="flex items-center gap-2"
                    >
                      <input type="hidden" name="account_id" value={r.id} />
                      <input
                        name="followers"
                        defaultValue={
                          r.self_followers ? String(r.self_followers) : ""
                        }
                        placeholder={
                          view === "missing" ? "e.g. 12K" : undefined
                        }
                        required={view === "missing"}
                        aria-label="Real followers"
                        className="input w-24"
                      />
                      <button
                        name="do"
                        value="verify"
                        className="btn-primary btn-sm"
                      >
                        <BadgeCheck size={14} /> Mark verified
                      </button>
                    </form>
                  )}
                  {view !== "missing" && (
                    <form action={checkFollowers}>
                      <input type="hidden" name="account_id" value={r.id} />
                      <button
                        name="do"
                        value="clear"
                        className="btn-secondary btn-sm"
                      >
                        <Trash2 size={14} /> Remove number
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
