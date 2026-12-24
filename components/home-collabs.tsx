"use client";

import { PostCollabButton } from "./post-collab-button";

import { Check, Handshake, MapPin, Plus, Search, SlidersHorizontal, Tag, Users, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useModalDialog } from "./use-modal-dialog";
import { CITIES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import type { Collab } from "@/lib/collabs/data";
import { CollabCall } from "./collab-call";
import { EmptyIcon } from "./empty-icon";

type Filters = { role: string | null; city: string | null; niche: string | null };
const NONE: Filters = { role: null, city: null, niche: null };

/** What's actually on the open collabs, most common first, so every choice finds something. */
function present(values: (string | null)[]) {
  const n = new Map<string, number>();
  for (const v of values) if (v) n.set(v, (n.get(v) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([v]) => v);
}

/**
 * Home's Collabs tab. Every open collab is already on the page, so the filters work instantly:
 * pick who they need, where, or what kind of content. Only choices that match something are shown.
 */
export function HomeCollabs({
  collabs,
  me,
  city,
  missing,
  fits = [],
  canPost = true,
}: {
  collabs: Collab[];
  me: string;
  city: string | null;
  missing?: readonly string[];
  fits?: string[];
  /** False for brand logins: they look at creator collabs but don't post one. */
  canPost?: boolean;
}) {
  const dialog = useModalDialog();
  const [q, setQ] = useState("");
  const [f, setF] = useState<Filters>(NONE);
  const groups = [
    { key: "role" as const, icon: Users, title: "Who they need", options: present(collabs.flatMap((c) => c.roles_needed)), label: (v: string) => labelFor(SKILLS, v) },
    { key: "city" as const, icon: MapPin, title: "City", options: present(collabs.map((c) => c.city_slug)), label: (v: string) => labelFor(CITIES, v) },
    { key: "niche" as const, icon: Tag, title: "Type of content", options: present(collabs.flatMap((c) => c.niches)), label: (v: string) => labelFor(NICHES, v) },
  ].filter((g) => g.options.length > 1);
  const active = groups.filter((g) => f[g.key]);
  const words = q.trim().toLowerCase();
  const shown = collabs.filter(
    (c) =>
      (!words || `${c.title} ${c.description}`.toLowerCase().includes(words)) &&
      (!f.role || c.roles_needed.includes(f.role as Collab["roles_needed"][number])) &&
      (!f.city || c.city_slug === f.city) &&
      (!f.niche || c.niches.includes(f.niche as Collab["niches"][number])),
  );
  const toggle = (key: keyof Filters, v: string) => setF((cur) => ({ ...cur, [key]: cur[key] === v ? null : v }));

  return (
    <>
      <div className="flex items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search projects"
            aria-label="Search projects"
            className="h-10 w-full rounded-full border border-line bg-card pr-4 pl-10 text-sm text-ink outline-none placeholder:text-muted focus:border-field"
          />
        </label>
        {groups.length > 0 && (
          <button type="button" onClick={() => dialog.current?.showModal()} className="btn-secondary relative w-10 px-0 sm:w-auto sm:px-4" aria-label="Filter projects">
            <SlidersHorizontal size={16} /> <span className="hidden sm:inline">Filter</span>
            {active.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-semibold text-ink tabular-nums sm:static sm:h-auto sm:min-w-0">
                {active.length}
              </span>
            )}
          </button>
        )}
        {canPost && (
          <PostCollabButton city={city} missing={missing} signedIn className="btn-secondary w-10 px-0 sm:w-auto sm:px-4" ariaLabel="Post a project">
            <Plus size={16} /> <span className="hidden sm:inline">Post a project</span>
          </PostCollabButton>
        )}
      </div>
      {active.length > 0 && (
        <div className="-mt-2 flex flex-wrap items-center gap-2">
          {active.map((g) => (
            <button key={g.key} type="button" onClick={() => setF((cur) => ({ ...cur, [g.key]: null }))} className="chip-strong gap-1 pr-2" aria-label={`Remove filter ${g.label(f[g.key]!)}`}>
              {g.label(f[g.key]!)} <X size={13} />
            </button>
          ))}
          <button type="button" onClick={() => setF(NONE)} className="text-sm font-medium text-muted hover:text-ink">
            Clear all
          </button>
        </div>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="collab-filter-title"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto w-[min(520px,calc(100vw-32px))] rounded-2xl bg-card p-0 text-ink shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-[2px] max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="collab-filter-title" className="text-lg font-semibold">
            Filter projects
          </h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="btn-ghost h-9 w-9 px-0">
            <X size={18} />
          </button>
        </div>
        <div className="flex max-h-[60dvh] flex-col gap-6 overflow-y-auto px-5 py-5">
          {groups.map(({ key, icon: Icon, title, options, label }) => (
            <section key={key} className="flex flex-col gap-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
                  <Icon size={14} />
                </span>
                {title}
              </h3>
              <div className="flex flex-wrap gap-2">
                {options.map((v) => {
                  const on = f[key] === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => toggle(key, v)}
                      aria-pressed={on}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors ${
                        on ? "border-ink bg-ink font-semibold text-white" : "border-line bg-card text-ink hover:border-field"
                      }`}
                    >
                      {on && <Check size={14} />}
                      {label(v)}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4">
          <button type="button" onClick={() => setF(NONE)} disabled={active.length === 0} className="btn-ghost px-3 disabled:opacity-40">
            Clear all
          </button>
          <button type="button" onClick={() => dialog.current?.close()} className="btn-primary">
            {shown.length === 0 ? "No matches" : `Show ${shown.length} ${shown.length === 1 ? "project" : "projects"}`}
          </button>
        </div>
      </dialog>

      {collabs.length === 0 ? (
        <div className="empty">
          <EmptyIcon icon={Handshake} />
          <p className="font-semibold text-ink">No open projects yet</p>
          <p className="max-w-sm text-sm">Be the first: post what you&apos;re planning and who you need.</p>
        </div>
      ) : shown.length === 0 ? (
        <div className="empty">
          <EmptyIcon icon={SlidersHorizontal} />
          <p className="font-semibold text-ink">No projects match</p>
          <button type="button" onClick={() => { setF(NONE); setQ(""); }} className="btn-secondary btn-sm">
            Clear filters
          </button>
        </div>
      ) : (
        shown.map((c) => <CollabCall key={c.id} collab={c} mine={c.author_id === me} fits={fits.includes(c.id)} viewOnly={!canPost} />)
      )}
      <Link href="/collabs" className="btn-secondary self-center">
        Search all projects
      </Link>
    </>
  );
}
