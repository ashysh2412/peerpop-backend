import type { Metadata } from "next";
import { Eye, Search, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { InstagramIcon, YouTubeIcon } from "@/components/brand-icons";
import { ShortlistStar } from "@/components/shortlist-star";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { type AdminCreator, filterCreators, getAllCreators } from "@/lib/admin/all-creators";
import { getShortlist } from "@/lib/admin/shortlist";
import { CITIES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { compactNumber } from "@/lib/format";
import { avatarUrl } from "@/lib/profile/avatar";
import { requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { saveShortlistNote } from "../shortlist-actions";

export const metadata: Metadata = { title: "All creators · Admin · Peerpop", robots: { index: false } };

const PAGE = 60;

export default function AllCreatorsPage({ searchParams }: PageProps<"/admin/creators">) {
  return (
    <main className="page flex flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <AllCreators searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function one(v: string | string[] | undefined) {
  return typeof v === "string" ? v.trim() : "";
}

async function AllCreators({ searchParams }: Pick<PageProps<"/admin/creators">, "searchParams">) {
  const { supabase } = await requireUser("/admin/creators");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const sp = await searchParams;
  const f = { q: one(sp.q), skill: one(sp.skill), niche: one(sp.niche), city: one(sp.city), profile: one(sp.profile), list: one(sp.list), sort: one(sp.sort) };
  const limit = Math.max(PAGE, Math.min(2000, Number(one(sp.n)) || PAGE));
  const db = createAdminClient();
  const [rows, shortlist] = await Promise.all([getAllCreators(db), getShortlist(db)]);
  const starred = new Set(shortlist?.keys() ?? []);
  const shown = filterCreators(rows, f, starred);
  const onShortlist = f.list === "shortlist";
  const params = (extra: Record<string, string>) => {
    const u = new URLSearchParams(Object.entries({ ...f, ...extra }).filter(([, v]) => v));
    return `/admin/creators?${u}`;
  };

  return (
    <>
      <div>
        <BackLink href="/admin">Admin</BackLink>
        <h1 className="page-title">{onShortlist ? "Shortlist" : "All creators"}</h1>
        <p className="mt-1 text-muted">
          Every creator&apos;s full profile, including private, hidden and half-filled ones. Tap Shortlist to save someone for Spotlight or a brand
          collab. Only admins see this page and the Shortlist; members never see it.
        </p>
      </div>

      {shortlist === null && <p className="card border-brand bg-brand-soft p-4 text-sm">Run SQL 35 in Supabase first, then the Shortlist buttons start working.</p>}

      <div className="flex flex-wrap gap-2">
        <Link href={params({ list: "", n: "" })} className={`${onShortlist ? "btn-secondary" : "btn-dark"} btn-sm`}>
          All creators ({rows.length})
        </Link>
        <Link href={params({ list: "shortlist", n: "" })} className={`${onShortlist ? "btn-dark" : "btn-secondary"} btn-sm`}>
          <Star size={14} /> Shortlist ({starred.size})
        </Link>
      </div>

      <form className="card flex flex-wrap items-center gap-2 p-3">
        {onShortlist && <input type="hidden" name="list" value="shortlist" />}
        <label className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-line px-3">
          <Search size={16} className="text-muted" />
          <input name="q" defaultValue={f.q} placeholder="Name, @handle or words in bio" className="h-9 flex-1 bg-transparent text-sm outline-none" />
        </label>
        <Select name="skill" value={f.skill} label="Any skill" options={SKILLS} />
        <Select name="niche" value={f.niche} label="Any niche" options={NICHES} />
        <Select name="city" value={f.city} label="Any city" options={CITIES} />
        <Select
          name="profile"
          value={f.profile}
          label="Any profile"
          options={[
            ["basics", "Basics done"],
            ["complete", "Fully complete"],
            ["incomplete", "Basics not done"],
            ["private", "Private or hidden"],
          ]}
        />
        <Select
          name="sort"
          value={f.sort}
          label="Most followers first"
          options={[["new", "Newest first"]]}
        />
        <button className="btn-primary btn-sm">Show</button>
        {(f.q || f.skill || f.niche || f.city || f.profile || f.sort) && (
          <Link href={params({ q: "", skill: "", niche: "", city: "", profile: "", sort: "", n: "" })} className="btn-ghost btn-sm">
            Clear
          </Link>
        )}
      </form>

      <p className="text-sm text-muted">
        {shown.length === 0 ? (onShortlist ? "Nobody on the Shortlist yet." : "Nobody matches these filters.") : `${shown.length} ${shown.length === 1 ? "creator" : "creators"}`}
      </p>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.slice(0, limit).map((r) => (
          <Card key={r.id} r={r} on={starred.has(r.id)} note={shortlist?.get(r.id)?.note ?? null} />
        ))}
      </ul>
      {shown.length > limit && (
        <Link href={params({ n: String(limit + PAGE) })} scroll={false} className="btn-secondary self-center">
          Show {Math.min(PAGE, shown.length - limit)} more
        </Link>
      )}
    </>
  );
}

function Select({ name, value, label, options }: { name: string; value: string; label: string; options: readonly (readonly [string, string])[] }) {
  return (
    <select name={name} defaultValue={value} className="h-9 rounded-xl border border-line bg-surface px-2 text-sm">
      <option value="">{label}</option>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}

function Card({ r, on, note }: { r: AdminCreator; on: boolean; note: string | null }) {
  const photo = avatarUrl(r.photo);
  const facts = [r.followers != null ? `${compactNumber(r.followers)} followers` : null, r.city ? labelFor(CITIES, r.city) : null].filter(Boolean).join(" · ");
  return (
    <li className="card flex flex-col gap-3 p-4">
      <div className="flex gap-3">
        <Link href={`/creators/${r.handle}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-sunken">
          {photo ? (
            <Image src={photo} alt={r.name} fill sizes="80px" className="object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-2xl font-bold text-muted">{r.name.slice(0, 1).toUpperCase()}</span>
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/creators/${r.handle}`} className="block truncate font-semibold hover:underline">
            {r.name}
          </Link>
          <p className="truncate text-xs text-muted">@{r.handle}</p>
          {facts && <p className="mt-0.5 truncate text-sm">{facts}</p>}
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
            {r.instagram && (
              <a href={r.instagram.startsWith("http") ? r.instagram : `https://instagram.com/${r.instagram.replace(/^@/, "")}`} target="_blank" rel="noreferrer" title="Instagram">
                <InstagramIcon size={18} />
              </a>
            )}
            {r.youtube && (
              <a href={r.youtube.startsWith("http") ? r.youtube : `https://youtube.com/${r.youtube}`} target="_blank" rel="noreferrer" title="YouTube">
                <YouTubeIcon size={18} color />
              </a>
            )}
            {r.isPrivate && <span className="chip py-0.5">Private</span>}
            {!r.listed && <span className="chip py-0.5">Hidden</span>}
            <span className={`chip py-0.5 ${r.gaps.length === 0 ? "text-success" : ""}`}>{r.gaps.length === 0 ? "Complete" : r.basics ? "Basics done" : `${7 - r.gaps.length}/7 done`}</span>
          </div>
        </div>
      </div>
      {(r.skills.length > 0 || r.niches.length > 0) && (
        <p className="line-clamp-1 text-xs text-muted">{[...r.skills.map((s) => labelFor(SKILLS, s)), ...r.niches.map((n) => labelFor(NICHES, n))].join(" · ")}</p>
      )}
      {r.bio && <p className="line-clamp-2 text-sm">{r.bio}</p>}
      {on && (
        <form action={saveShortlistNote} className="flex gap-2">
          <input type="hidden" name="user_id" value={r.id} />
          <input name="note" defaultValue={note ?? ""} maxLength={300} placeholder="Note, e.g. Spotlight 24 Dec" className="h-8 min-w-0 flex-1 rounded-lg border border-line px-2 text-sm" />
          <button className="btn-secondary btn-sm">Save</button>
        </form>
      )}
      <div className="mt-auto grid grid-cols-2 gap-2">
        <Link href={`/creators/${r.handle}`} className="btn-secondary btn-sm">
          <Eye size={15} /> Full profile
        </Link>
        <ShortlistStar userId={r.id} on={on} />
      </div>
    </li>
  );
}
