import type { Metadata } from "next";
import { ChevronRight, MessageCircle, Plus, Search, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { RowsSkeleton } from "@/components/skeleton";
import { brandCollabFacts } from "@/lib/brand-collabs/catalog";
import { getBrandChats, getOwnBrandCollabs } from "@/lib/brand-collabs/data";
import { requireOrg } from "@/lib/brand-collabs/require";
import { closesLabel } from "@/lib/collabs/open-days";
import { orgTypeLabel } from "@/lib/org/catalog";

export const metadata: Metadata = { title: "Brand collabs · Peerpop", robots: { index: false } };

function currentTime() {
  return Date.now();
}

/** Home for brand and agency logins: their brand collabs, who's interested, and their chats with creators. */
export default function BrandHomePage() {
  return (
    <main className="page-narrow flex flex-col gap-6">
      <Suspense fallback={<RowsSkeleton count={3} />}>
        <BrandHome />
      </Suspense>
    </main>
  );
}

async function BrandHome() {
  const { supabase, user, org } = await requireOrg("/brand");
  const [collabs, chats] = await Promise.all([getOwnBrandCollabs(supabase, user.id), getBrandChats(supabase)]);
  const now = currentTime();
  const kind = orgTypeLabel(org.org_type);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">{org.org_name}</p>
          <h1 className="page-title">Brand collabs</h1>
        </div>
        <Link href="/brand/new" className="btn-dark">
          <Plus size={16} /> Post a brand collab
        </Link>
      </div>

      {collabs.length === 0 ? (
        <section className="card flex flex-col gap-5 p-6 sm:p-8">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Find creators for your {kind.toLowerCase()} in 3 steps</h2>
            <p className="mt-1 text-sm text-muted">Stop chasing creators. Start discovering them.</p>
          </div>
          <ol className="flex flex-col gap-4">
            {[
              ["Post what you need", "Requirement, city, niche and follower range. Takes a minute."],
              ["Creators tap \"I'm in\"", "Creators who fit see it on Peerpop and show interest."],
              ["Open profiles and chat", "See their work and numbers in one tap, then chat right here on Peerpop."],
            ].map(([title, text], i) => (
              <li key={title} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-ink">{i + 1}</span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ol>
          <Link href="/brand/new" className="btn-dark btn-lg self-start">
            <Plus size={18} /> Post a brand collab
          </Link>
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          {collabs.map((c) => {
            const closes = c.status === "open" ? closesLabel(c.closes_at, now) : null;
            return (
              <Link key={c.id} href={`/brand/collabs/${c.id}`} className="card-link flex items-center gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">{c.requirement}</p>
                  <p className="mt-1 truncate text-sm text-muted">{brandCollabFacts(c).map(([, v]) => v).join(" · ")}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${c.interested > 0 ? "bg-ink text-brand" : "bg-sunken text-muted"}`}>
                      <Users size={12} /> {c.interested} interested
                    </span>
                    <span className="text-muted">{closes ?? "Closed"}</span>
                  </p>
                </div>
                <ChevronRight size={18} className="shrink-0 text-muted" />
              </Link>
            );
          })}
        </section>
      )}

      <Link href="/creators?sort=newest" className="card-link flex items-center gap-4 p-5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-ink" aria-hidden>
          <Search size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Find creators</span>
          <span className="block text-sm text-muted">See who&apos;s on Peerpop. Search by niche, city and followers, newest first.</span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-muted" />
      </Link>

      {chats.length > 0 && (
        <section className="card p-2">
          <h2 className="flex items-center gap-2 px-3 pt-3 pb-2 font-semibold">
            <MessageCircle size={18} /> Chats with creators
          </h2>
          <ul>
            {chats.map((c) => (
              <li key={c.creator_id}>
                <Link href={`/brand/chat/${c.creator_handle}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-sunken">
                  <Avatar path={c.creator_photo} name={c.creator_name} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate ${c.unread ? "font-semibold" : "font-medium"}`}>{c.creator_name}</span>
                    <span className="block truncate text-sm text-muted">
                      {c.last_from_me ? "You: " : ""}
                      {c.last_body}
                    </span>
                  </span>
                  {c.unread > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-bold text-ink">{c.unread}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-sm text-muted">
        Questions? Write to{" "}
        <a href="mailto:hello@peerpop.in" className="font-semibold text-ink hover:underline">
          hello@peerpop.in
        </a>
      </p>
    </>
  );
}
