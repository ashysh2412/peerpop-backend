import { ArrowRight, Check, MapPin, Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CITIES, SKILLS, labelFor } from "@/lib/catalog";
import type { Collab } from "@/lib/collabs/data";
import type { StarterSteps } from "@/lib/feed/data";
import { CollabIcon } from "./brand-icons";
import { FitsYou } from "./fits-you";

const CONNECT_GOAL = 3;

/** The setup checklist for new creators. Renders nothing once every step is done. `compact` is a one-line version for phones. */
export function GetStarted({ steps, compact }: { steps: StarterSteps; compact?: boolean }) {
  const items = [
    {
      done: steps.photo,
      label: "Add a profile photo",
      href: "/settings/profile",
    },
    {
      done: steps.video,
      label: "Show a video of your work",
      href: "/settings/profile#videos",
    },
    { done: steps.post, label: "Share your first post", href: "/home?tab=feed#compose" },
    {
      done: steps.connections >= CONNECT_GOAL,
      label: `Connect with ${CONNECT_GOAL} creators (${Math.min(steps.connections, CONNECT_GOAL)}/${CONNECT_GOAL})`,
      href: "/creators",
    },
  ];
  const done = items.filter((i) => i.done).length;
  if (done === items.length) return null;
  if (compact) {
    const next = items.find((i) => !i.done)!;
    return (
      <Link href={next.href} className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 text-sm shadow-sm transition hover:bg-sunken">
        <span className="h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-sunken">
          <span className="bg-brand-gradient block h-full rounded-full" style={{ width: `${(done / items.length) * 100}%` }} />
        </span>
        <span className="min-w-0 flex-1 truncate">
          <span className="font-semibold">{next.label}</span>{" "}
          <span className="text-muted">
            {done} of {items.length}
          </span>
        </span>
        <ArrowRight size={15} className="shrink-0 text-muted" />
      </Link>
    );
  }

  return (
    <section className="card flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Get started</h2>
        <Link href="/settings/profile" className="text-xs font-semibold text-brand-ink hover:underline">
          My profile
        </Link>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-sunken">
        <div className="bg-brand-gradient h-full rounded-full" style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <p className="text-xs text-muted">
        {done} of {items.length} done. Complete profiles get more collab requests.
      </p>
      <ul className="-mx-2 flex flex-col">
        {items.map((i) => (
          <li key={i.label}>
            <Link href={i.href} className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm transition hover:bg-sunken">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${i.done ? "bg-brand-gradient text-ink" : "border-2 border-line"}`}
              >
                {i.done && <Check size={12} strokeWidth={3} />}
              </span>
              <span className={`flex-1 ${i.done ? "text-muted line-through" : "font-medium"}`}>{i.label}</span>
              {!i.done && <ArrowRight size={14} className="text-muted" />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The newest open collabs, for the right-hand column. */
function NewCollabs({ collabs, fits = [] }: { collabs: Collab[]; fits?: string[] }) {
  return (
    <section className="card flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">New collabs</h2>
        <Link href="/collabs" className="text-xs font-semibold text-brand-ink hover:underline">
          See all
        </Link>
      </div>
      {collabs.length === 0 ? (
        <p className="text-sm text-muted">No open collabs right now. Start one and creators will hear about it.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {collabs.map((c) => (
            <li key={c.id}>
              <Link href={`/collabs/${c.id}`} className="-mx-2 flex items-start gap-3 rounded-xl p-2 transition hover:bg-sunken">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
                  <CollabIcon size={16} />
                </span>
                <span className="min-w-0">
                  {fits.includes(c.id) && <FitsYou className="mb-1" />}
                  <span className="line-clamp-2 text-sm leading-snug font-semibold">{c.title}</span>
                  <span className="flex items-center gap-1 truncate text-xs text-muted">
                    <MapPin size={11} className="shrink-0" />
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
        <Plus size={15} /> Post a collab
      </Link>
    </section>
  );
}

/**
 * The right-hand column on Home for wide screens: Creator News, your collab Jodi, the newest collabs, then setup.
 * New creators aren't repeated here: they're in "Just joined".
 */
export function HomeRail({ steps, collabs, jodi, fits, news }: { steps: StarterSteps; collabs: Collab[]; jodi?: ReactNode; fits?: string[]; news?: ReactNode }) {
  return (
    <aside className="hidden flex-col gap-4 lg:flex">
      {news}
      {jodi}
      <NewCollabs collabs={collabs} fits={fits} />
      <GetStarted steps={steps} />
    </aside>
  );
}
