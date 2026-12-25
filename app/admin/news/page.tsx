import type { Metadata } from "next";
import { Check, EyeOff, Plus, Undo2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { RowsSkeleton } from "@/components/skeleton";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { CITIES } from "@/lib/catalog";
import { type NewsItem, dateRange, isCurrent, shortDate } from "@/lib/news/rules";
import { requireUser } from "@/lib/profile/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { publishAllDrafts, saveNewsItem, setNewsStatus } from "./actions";

export const metadata: Metadata = { title: "Creator News · Admin · Peerpop", robots: { index: false } };

const KIND_LABEL = { news: "News", event: "Event", deal: "Brand deal" } as const;

function currentTime() {
  return Date.now();
}

export default function AdminNewsPage() {
  return (
    <main className="page flex flex-col gap-6">
      <Suspense fallback={<RowsSkeleton />}>
        <AdminNews />
      </Suspense>
    </main>
  );
}

async function AdminNews() {
  const { supabase } = await requireUser("/admin/news");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const { data, error } = await createAdminClient()
    .from("creator_news")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(300);
  const now = currentTime();
  const items = (data ?? []) as NewsItem[];
  const drafts = items.filter((i) => i.status === "draft");
  const live = items.filter((i) => i.status === "published" && isCurrent(i, now, 14));
  const older = items.filter((i) => i.status !== "draft" && !live.includes(i)).slice(0, 40);
  // The daily helper runs every morning (7:34 AM). If nothing came for over a day, say so loudly.
  const lastDaily = items.filter((i) => i.added_by === "daily").map((i) => Date.parse(i.created_at ?? "")).filter(Number.isFinite).sort((a, b) => b - a)[0];
  const quiet = !lastDaily || now - lastDaily > 30 * 3_600_000;
  const lastLabel = lastDaily ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(lastDaily) : null;

  return (
    <>
      <div>
        <BackLink href="/admin">Admin</BackLink>
        <h1 className="page-title">Creator News</h1>
        <p className="mt-1 text-muted">
          Every morning new items (news, events and brand deals, each with its source) go live by themselves, newest on top. Hide or
          edit any you don&apos;t want. Members see them on Home and at{" "}
          <Link href="/news" target="_blank" className="font-semibold underline">
            peerpop.in/news
          </Link>
          .
        </p>
        <Link href="/admin/news/email" className="btn-secondary btn-sm mt-3 w-fit">
          Creator News email
        </Link>
      </div>

      {error ? (
        <p className="card border-brand bg-brand-soft p-4 text-sm">Run SQL 40 in Supabase first, then refresh this page.</p>
      ) : (
        <>
          <p className={`rounded-2xl px-4 py-3 text-sm ${quiet ? "bg-danger-soft font-semibold text-danger" : "bg-sunken"}`}>
            {lastLabel ? `Last new item from the daily helper: ${lastLabel}.` : "The daily helper hasn't added anything yet."}
            {quiet && " Nothing new for over a day. Tell Claude in the Creator News thread so it can check the daily run."}
          </p>
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-semibold">Waiting for you ({drafts.length})</h2>
              {drafts.length > 1 && (
                <form action={publishAllDrafts}>
                  <button className="btn-primary btn-sm">
                    <Check size={14} /> Publish all {drafts.length}
                  </button>
                </form>
              )}
            </div>
            {drafts.length === 0 ? <p className="text-sm text-muted">No drafts right now. New ones arrive every morning.</p> : <List items={drafts} now={now} />}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Showing now ({live.length})</h2>
            {live.length === 0 ? <p className="text-sm text-muted">Nothing is showing yet.</p> : <List items={live} now={now} />}
          </section>

          <section className="card flex flex-col gap-3 p-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Plus size={18} /> Add one yourself
            </h2>
            <p className="text-sm text-muted">For example an Instagram post or an event you heard about. It shows straight away.</p>
            <ItemForm />
          </section>

          {older.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Hidden or finished</h2>
              <List items={older} now={now} />
            </section>
          )}
        </>
      )}
    </>
  );
}

function List({ items, now }: { items: NewsItem[]; now: number }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((i) => (
        <li key={i.id} className="card flex flex-col gap-2 p-4">
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="rounded-full bg-ink px-2 py-0.5 font-bold text-brand">{KIND_LABEL[i.kind]}</span>
            {i.tag && <span className="chip">{i.tag}</span>}
            {i.kind === "event" ? dateRange(i.item_date, i.end_date) : shortDate(i.item_date, now)}
            {i.place && <span>· {i.place}</span>}
            {i.kind === "deal" && i.end_date && <span>· apply by {shortDate(i.end_date, now)}</span>}
            <span>· {i.added_by === "daily" ? "daily helper" : "added by you"}</span>
          </p>
          <p className="font-semibold">{i.title}</p>
          {i.summary && <p className="text-sm text-muted">{i.summary}</p>}
          <a href={i.url} target="_blank" rel="noopener noreferrer" className="w-fit text-sm font-semibold break-all underline">
            {i.source_name}: {i.url}
          </a>
          <div className="flex flex-wrap gap-2">
            {i.status !== "published" && (
              <StatusButton id={i.id} status="published" className="btn-primary btn-sm">
                <Check size={14} /> Publish
              </StatusButton>
            )}
            {i.status !== "hidden" && (
              <StatusButton id={i.id} status="hidden" className="btn-secondary btn-sm">
                <EyeOff size={14} /> Hide
              </StatusButton>
            )}
            {i.status === "hidden" && (
              <StatusButton id={i.id} status="draft" className="btn-ghost btn-sm">
                <Undo2 size={14} /> Back to drafts
              </StatusButton>
            )}
          </div>
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-muted">Edit</summary>
            <div className="pt-3">
              <ItemForm item={i} />
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

function StatusButton({ id, status, className, children }: { id: string; status: string; className: string; children: React.ReactNode }) {
  return (
    <form action={setNewsStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={className}>{children}</button>
    </form>
  );
}

function ItemForm({ item }: { item?: NewsItem }) {
  return (
    <form action={saveNewsItem} className="grid gap-3 sm:grid-cols-2">
      {item && <input type="hidden" name="id" value={item.id} />}
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">Type</span>
        <select name="kind" defaultValue={item?.kind ?? "news"} className="input">
          <option value="news">News</option>
          <option value="event">Event</option>
          <option value="deal">Brand deal</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">Label (YouTube, Instagram, Paid, Barter…)</span>
        <input name="tag" defaultValue={item?.tag ?? ""} maxLength={24} className="input" />
      </label>
      <label className="flex flex-col gap-1 text-sm sm:col-span-2">
        <span className="label">Headline (our own words)</span>
        <input name="title" required minLength={3} maxLength={140} defaultValue={item?.title ?? ""} className="input" />
      </label>
      <label className="flex flex-col gap-1 text-sm sm:col-span-2">
        <span className="label">1-2 lines on why it matters</span>
        <textarea name="summary" maxLength={400} rows={2} defaultValue={item?.summary ?? ""} className="textarea" />
      </label>
      <label className="flex flex-col gap-1 text-sm sm:col-span-2">
        <span className="label">Link (https://…)</span>
        <input name="url" type="url" required pattern="https://.*" defaultValue={item?.url ?? ""} className="input" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">Source name</span>
        <input name="source_name" required minLength={2} maxLength={60} defaultValue={item?.source_name ?? ""} className="input" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">Date (story date, or event&apos;s first day)</span>
        <input name="item_date" type="date" defaultValue={item?.item_date ?? ""} className="input" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">Last day (event end, or apply by)</span>
        <input name="end_date" type="date" defaultValue={item?.end_date ?? ""} className="input" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">Place as shown (e.g. Mumbai, Online)</span>
        <input name="place" maxLength={60} defaultValue={item?.place ?? ""} className="input" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">Peerpop city (for &quot;near you first&quot;)</span>
        <select name="city_slug" defaultValue={item?.city_slug ?? ""} className="input">
          <option value="">None / online</option>
          {CITIES.map(([slug, name]) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <div className="sm:col-span-2">
        <button className="btn-primary btn-sm">{item ? "Save changes" : "Add and show"}</button>
      </div>
    </form>
  );
}
