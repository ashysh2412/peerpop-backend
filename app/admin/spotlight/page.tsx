import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { CardsSkeleton } from "@/components/skeleton";
import { SpotlightStar } from "@/components/spotlight-star";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { requireUser } from "@/lib/profile/data";
import { listEvents } from "@/lib/spotlight/admin";
import { PLATFORM_LABEL, spotlightDate } from "@/lib/spotlight/rules";
import { createSpotlight } from "./actions";

export const metadata: Metadata = { title: "Peerpop Spotlight · Admin · Peerpop", robots: { index: false } };

export default function SpotlightAdminPage({ searchParams }: PageProps<"/admin/spotlight">) {
  return (
    <main className="page flex max-w-3xl flex-col gap-6">
      <Suspense fallback={<CardsSkeleton />}>
        <SpotlightAdmin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const STATUS: Record<string, string> = { draft: "Draft", scheduled: "Scheduled", published: "Published" };

async function SpotlightAdmin({ searchParams }: Pick<PageProps<"/admin/spotlight">, "searchParams">) {
  const { supabase } = await requireUser("/admin/spotlight");
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const { msg } = await searchParams;
  const events = await listEvents();

  return (
    <>
      <div>
        <BackLink href="/admin">Admin</BackLink>
        <h1 className="page-title flex items-center gap-2">
          <SpotlightStar size={26} /> Peerpop Spotlight
        </h1>
        <p className="mt-1 text-muted">
          Celebrate creators with a badge on their profile, a pinned post in everyone&apos;s feed for 7 days, a bell for every member and one
          congratulations email to each featured creator. Nobody is picked automatically.
        </p>
      </div>
      {typeof msg === "string" && <p className="rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium">{msg}</p>}
      {events === null ? (
        <p className="card p-5 text-sm">
          Run <b>SQL 27</b> in Supabase first, then refresh this page.
        </p>
      ) : (
        <>
          <form action={createSpotlight} className="card flex flex-col gap-4 p-5">
            <h2 className="font-semibold">New Spotlight</h2>
            <label className="flex flex-col gap-1 text-sm">
              Title
              <input name="title" required maxLength={120} defaultValue="Peerpop Spotlight – Instagram Creators" className="input" />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Category
              <input name="category" required maxLength={80} defaultValue="Instagram Creators" className="input" />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Description (shown on the post and in the badge)
              <textarea
                name="description"
                maxLength={600}
                rows={2}
                className="textarea"
                defaultValue="Celebrating creators who have built remarkable audiences on Instagram."
              />
            </label>
            <div className="flex flex-wrap gap-4">
              <label className="flex flex-col gap-1 text-sm">
                Platform
                <select name="platform" className="input" defaultValue="instagram">
                  <option value="instagram">Instagram</option>
                  <option value="youtube">YouTube</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                How many creators
                <input name="target_count" type="number" min={1} max={20} defaultValue={3} className="input w-28" />
              </label>
            </div>
            <button className="btn-primary self-start">Create and pick creators</button>
          </form>

          <section className="flex flex-col gap-2">
            <h2 className="font-semibold">All Spotlights</h2>
            {events.length === 0 ? (
              <p className="text-sm text-muted">None yet.</p>
            ) : (
              <ul className="card divide-y divide-line overflow-hidden">
                {events.map((e) => (
                  <li key={e.id}>
                    <Link href={`/admin/spotlight/${e.id}`} className="flex items-center gap-3 p-4 hover:bg-card-hover">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{e.title}</p>
                        <p className="text-xs text-muted">
                          {PLATFORM_LABEL[e.platform]} · {e.category}
                          {e.published_at ? ` · ${spotlightDate(e.published_at)}` : e.publish_at ? ` · goes out ${spotlightDate(e.publish_at)}` : ""}
                        </p>
                      </div>
                      <span className={`chip py-0.5 text-xs ${e.status === "published" ? "bg-ink text-brand" : ""}`}>{STATUS[e.status]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
