import type { Metadata } from "next";
import { Check, ExternalLink, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { CITIES, labelFor } from "@/lib/catalog";
import { compactNumber } from "@/lib/format";
import { avatarUrl } from "@/lib/profile/avatar";
import { requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { togglePick } from "./actions";

export const metadata: Metadata = { title: "Website creators · Admin · Peerpop", robots: { index: false } };

type Row = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string;
  city_slug: string | null;
  max_followers: number | null;
  max_followers_verified: boolean;
};

export default function WebsitePage() {
  return (
    <main className="page flex flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <Website />
      </Suspense>
    </main>
  );
}

async function Website() {
  const { supabase } = await requireUser("/admin/website");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const db = createAdminClient();
  const [{ data }, { data: picks, error }, { data: official }] = await Promise.all([
    db
      .from("creator_search_rows")
      .select("user_id, handle, display_name, photo_path, city_slug, max_followers, max_followers_verified")
      .not("photo_path", "is", null)
      .order("max_followers", { ascending: false, nullsFirst: false })
      .limit(300),
    db.from("website_picks").select("user_id"),
    db.from("official_accounts").select("user_id"),
  ]);
  const skip = new Set((official ?? []).map((o) => o.user_id as string));
  const picked = new Set((picks ?? []).map((p) => p.user_id as string));
  const rows = ((data ?? []) as Row[]).filter((r) => !skip.has(r.user_id));
  const chosen = rows.filter((r) => picked.has(r.user_id));
  const others = rows.filter((r) => !picked.has(r.user_id));

  return (
    <>
      <div>
        <BackLink href="/admin">Admin</BackLink>
        <h1 className="page-title">Website creators</h1>
        <p className="mt-1 text-muted">
          Pick the creators that visitors see on the website&apos;s Find creators page. They show highest followers first. If you pick nobody,
          visitors see the creators with the most followers.
        </p>
      </div>

      {error ? (
        <p className="card border-brand bg-brand-soft p-4 text-sm">Run SQL 28 in Supabase first, then refresh this page.</p>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-semibold">On the website ({chosen.length})</h2>
              <Link href="/creators" target="_blank" className="btn-secondary btn-sm">
                <ExternalLink size={14} /> See Find creators
              </Link>
            </div>
            {chosen.length === 0 ? <p className="text-sm text-muted">Nobody picked yet. Tap &quot;Show on website&quot; under a photo below.</p> : <Grid rows={chosen} on />}
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">All creators with a photo</h2>
            <Grid rows={others} on={false} />
          </section>
        </>
      )}
    </>
  );
}

function Grid({ rows, on }: { rows: Row[]; on: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {rows.map((r) => (
        <li key={r.user_id} className="card flex flex-col overflow-hidden">
          <Link href={`/creators/${r.handle}`} target="_blank" className="relative block aspect-[4/5] bg-sunken">
            <Image src={avatarUrl(r.photo_path)!} alt={r.display_name} fill sizes="240px" className="object-cover" />
          </Link>
          <div className="flex flex-1 flex-col gap-2 p-3">
            <p className="truncate text-sm font-semibold">{r.display_name}</p>
            <p className="truncate text-xs text-muted">
              {r.max_followers != null ? `${compactNumber(r.max_followers)} ${r.max_followers_verified ? "subs" : "followers"}` : "No followers added"}
              {r.city_slug ? ` · ${labelFor(CITIES, r.city_slug)}` : ""}
            </p>
            <form action={togglePick} className="mt-auto">
              <input type="hidden" name="user_id" value={r.user_id} />
              <input type="hidden" name="on" value={on ? "0" : "1"} />
              <button className={`${on ? "btn-secondary" : "btn-primary"} btn-sm w-full`}>
                {on ? (
                  <>
                    <Check size={14} /> On website · Remove
                  </>
                ) : (
                  <>
                    <Plus size={14} /> Show on website
                  </>
                )}
              </button>
            </form>
          </div>
        </li>
      ))}
    </ul>
  );
}
