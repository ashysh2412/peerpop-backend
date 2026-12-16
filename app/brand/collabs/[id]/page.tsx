import type { Metadata } from "next";
import { ArrowLeft, BriefcaseBusiness, Check, MessageCircle } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { closeBrandCollab } from "@/app/brand/actions";
import { Avatar } from "@/components/avatar";
import { InstagramIcon } from "@/components/brand-icons";
import { RowsSkeleton } from "@/components/skeleton";
import { CITIES, NICHES, labelFor } from "@/lib/catalog";
import { brandCollabFacts } from "@/lib/brand-collabs/catalog";
import { getApplicants, getOwnBrandCollab } from "@/lib/brand-collabs/data";
import { requireOrg } from "@/lib/brand-collabs/require";
import { closesLabel } from "@/lib/collabs/open-days";
import { compactNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Brand collab · Peerpop", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function currentTime() {
  return Date.now();
}

/** One brand collab, for the brand that posted it: the details and the creators who said "I'm in". */
export default function BrandCollabPage(props: PageProps<"/brand/collabs/[id]">) {
  return (
    <main className="page-narrow flex flex-col gap-6">
      <Suspense fallback={<RowsSkeleton count={3} />}>
        <BrandCollab {...props} />
      </Suspense>
    </main>
  );
}

async function BrandCollab({ params, searchParams }: PageProps<"/brand/collabs/[id]">) {
  const { id } = await params;
  const { posted } = await searchParams;
  const { supabase } = await requireOrg(`/brand/collabs/${id}`);
  if (!UUID.test(id)) notFound();
  const collab = await getOwnBrandCollab(supabase, id);
  if (!collab) notFound();
  const applicants = await getApplicants(supabase, id);
  const now = currentTime();
  const open = collab.status === "open" && Date.parse(collab.closes_at) > now;
  const closes = open ? closesLabel(collab.closes_at, now) : null;
  const justPosted = posted === "1";

  return (
    <>
      <div>
        {!justPosted && (
          <Link href="/brand" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
            <ArrowLeft size={16} /> All brand collabs
          </Link>
        )}
        <h1 className="page-title">{justPosted ? "Brand collab posted" : "Your brand collab"}</h1>
        <p className="mt-1 text-muted">{justPosted ? "Sit back. Creators come to you." : "Creators who are interested show up below."}</p>
      </div>

      <section className="card flex flex-col gap-4 p-5 sm:p-6">
        {justPosted && (
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-ink px-3 py-1.5 text-sm font-semibold text-brand">
            <Check size={15} strokeWidth={3} /> Brand collab posted
          </span>
        )}
        <div className="flex flex-col gap-3 rounded-2xl border border-line p-4">
          <span className="inline-flex items-center gap-1 self-start rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-ink">
            <BriefcaseBusiness size={12} /> Brand collab
          </span>
          <p className="text-lg leading-snug font-semibold">{collab.requirement}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {brandCollabFacts(collab).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="text-sm text-muted">
          {open
            ? `Creators who fit can now apply. We'll let you know when they do. ${closes ?? ""}.`
            : "This brand collab is closed. Creators can't apply any more, but you can still chat with those who did."}
        </p>

        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-muted">Interested creators · {applicants.length}</h2>
          {applicants.length === 0 ? (
            <p className="rounded-2xl bg-sunken px-4 py-5 text-center text-sm text-muted">No one yet. Creators see your brand collab on their Home under Brand Collabs.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {applicants.map((a) => {
                const details = [
                  a.niches[0] ? labelFor(NICHES, a.niches[0]) : null,
                  a.city_slug ? labelFor(CITIES, a.city_slug) : null,
                  a.max_followers != null ? `${compactNumber(a.max_followers)} followers` : null,
                ].filter(Boolean);
                return (
                  <li key={a.creator_id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-brand/50 bg-brand-soft/60 p-3">
                    <Avatar path={a.photo_path} name={a.display_name} size={48} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate font-semibold">
                        {a.display_name}
                        <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-brand">I&apos;m in</span>
                      </p>
                      <p className="truncate text-sm text-muted">{details.join(" · ")}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link href={`/brand/chat/${a.handle}`} className="btn-secondary btn-sm" aria-label={`Message ${a.display_name}`}>
                        <MessageCircle size={15} /> Message
                      </Link>
                      {a.is_listed ? (
                        <Link href={`/creators/${a.handle}`} className="btn-dark btn-sm">
                          View profile
                        </Link>
                      ) : a.instagram_handle ? (
                        <a href={`https://www.instagram.com/${a.instagram_handle}/`} target="_blank" rel="noopener noreferrer" className="btn-dark btn-sm">
                          <InstagramIcon size={14} /> Instagram
                        </a>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/brand/new" className="btn-secondary">
          Post another brand collab
        </Link>
        {open && (
          <form action={closeBrandCollab}>
            <input type="hidden" name="id" value={collab.id} />
            <button type="submit" className="text-sm font-medium text-muted hover:text-ink">
              Close this brand collab
            </button>
          </form>
        )}
      </div>
      {justPosted && (
        <Link href="/brand" className="text-center text-sm font-semibold text-ink hover:underline">
          Go to all brand collabs
        </Link>
      )}
    </>
  );
}
