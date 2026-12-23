import { Check, MapPin, Plus } from "lucide-react";
import { acceptConnection } from "@/app/network/actions";
import Link from "next/link";
import type { ReactNode } from "react";
import { CITIES, SKILLS, labelFor } from "@/lib/catalog";
import type { Collab } from "@/lib/collabs/data";
import type { Suggestion } from "@/lib/feed/data";
import { Avatar } from "./avatar";
import { CollabIcon } from "./brand-icons";
import { ConnectPanel } from "./connect-panel";

/** A titled card in a right-hand column, with an optional "See all" link. */
export function RailSection({ title, href, linkText = "See all", children }: { title: ReactNode; href?: string; linkText?: string; children: ReactNode }) {
  return (
    <section className="card flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {href && (
          <Link href={href} className="text-xs font-semibold text-brand-ink hover:underline">
            {linkText}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Creators near you or in your niche, each with a Connect button. */
export function PeopleRail({
  people,
  title = "People you may know",
  viewOnly = false,
  href = "/creators",
}: {
  people: Suggestion[];
  title?: string;
  /** Brand logins: a View button instead of Connect. */
  viewOnly?: boolean;
  href?: string;
}) {
  if (people.length === 0) return null;
  return (
    <RailSection title={title} href={href}>
      <ul className="flex flex-col gap-3">
        {people.map((p) => (
          <li key={p.user_id} className="flex items-center gap-3">
            <Link href={`/creators/${p.handle}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar path={p.photo_path} name={p.display_name} size={36} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold hover:underline">{p.display_name}</span>
                <span className="block truncate text-xs text-muted">{p.city_slug ? labelFor(CITIES, p.city_slug) : "Creator"}</span>
              </span>
            </Link>
            <div className="shrink-0">
              {viewOnly ? (
                <Link href={`/creators/${p.handle}`} className="btn-secondary btn-sm">
                  View
                </Link>
              ) : (
                <ConnectPanel otherId={p.user_id} name={p.display_name} state={{ kind: "none" }} compact />
              )}
            </div>
          </li>
        ))}
      </ul>
    </RailSection>
  );
}

/** A short list of open collabs with a way to post your own. */
export function CollabsRail({ collabs, title = "New projects" }: { collabs: Pick<Collab, "id" | "title" | "city_slug" | "roles_needed">[]; title?: string }) {
  return (
    <RailSection title={title} href="/collabs">
      {collabs.length === 0 ? (
        <p className="text-sm text-muted">No open projects right now. Start one and creators nearby will hear about it.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {collabs.map((c) => (
            <li key={c.id}>
              <Link href={`/collabs/${c.id}`} className="-mx-2 flex items-start gap-3 rounded-xl p-2 transition-colors hover:bg-sunken">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
                  <CollabIcon size={16} />
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-sm leading-snug font-semibold">{c.title}</span>
                  <span className="flex items-center gap-1 truncate text-xs text-muted">
                    <MapPin size={12} className="shrink-0" />
                    {c.city_slug ? labelFor(CITIES, c.city_slug) : "Any city (online)"}
                    {c.roles_needed.length > 0 && `, needs ${c.roles_needed.map((r) => labelFor(SKILLS, r).toLowerCase()).join(", ")}`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/collabs/new" className="btn-secondary btn-sm">
        <Plus size={15} /> Post a project
      </Link>
    </RailSection>
  );
}

type Waiting = { total: number; requests: { id: string; profile: { handle: string; display_name: string; photo_path: string | null } }[] };

/** People waiting for you to accept, with Accept right there. Renders nothing when nobody is waiting. */
export function RequestsRail({ total, requests }: Waiting) {
  if (total === 0) return null;
  return (
    <RailSection title={`Waiting for you · ${total}`} href="/network" linkText="See all">
      <ul className="flex flex-col gap-3">
        {requests.map((r) => (
          <li key={r.id} className="flex items-center gap-3">
            <Link href={`/creators/${r.profile.handle}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar path={r.profile.photo_path} name={r.profile.display_name} size={36} />
              <span className="truncate text-sm font-semibold hover:underline">{r.profile.display_name}</span>
            </Link>
            <form action={acceptConnection}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="chat" value={r.profile.handle} />
              <button className="btn-primary btn-sm">
                <Check size={15} /> Accept
              </button>
            </form>
          </li>
        ))}
      </ul>
    </RailSection>
  );
}
