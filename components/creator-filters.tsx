"use client";

import { Check, ChevronDown, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { useModalDialog } from "./use-modal-dialog";
import { CITIES, LANGUAGES, NICHES, SKILLS, labelFor, type Niche } from "@/lib/catalog";
import { FOLLOWER_BUCKETS, toQueryString, type SearchFilters } from "@/lib/search/params";
import { Dropdown } from "./dropdown";
import { ChipPicker } from "./chip-picker";

/**
 * The filter bar on the Creators page: one row of pills (City, Niche, Followers, Open to collab)
 * that apply as soon as you pick, plus "More" for the rarely used ones (skills, language, sort).
 * City, Niche and Followers open a short searchable list.
 */
export function CreatorFilters({ filters }: { filters: SearchFilters }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const go = (overrides: Partial<SearchFilters>) =>
    startTransition(() => router.push(`/creators${toQueryString(filters, { ...overrides, page: 1 })}`, { scroll: false }));

  const more = filters.skills.length + filters.langs.length + (filters.verified ? 1 : 0) + (filters.sort !== "audience" ? 1 : 0);
  const any = !!(filters.city || filters.followers || filters.collab || filters.niches.length || more);
  const nicheLabel =
    filters.niches.length === 1 ? labelFor(NICHES, filters.niches[0]) : filters.niches.length > 1 ? `${filters.niches.length} niches` : null;

  return (
    <div className={`-mx-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 ${pending ? "opacity-60" : ""}`}>
      <OptionPill
        label="City"
        icon={<MapPin size={14} />}
        anyLabel="Any city"
        options={CITIES}
        value={filters.city}
        onPick={(v) => go({ city: v })}
      />
      <OptionPill
        label="Niche"
        anyLabel="Any niche"
        options={NICHES}
        value={filters.niches.length === 1 ? filters.niches[0] : null}
        shown={nicheLabel}
        onPick={(v) => go({ niches: v ? [v as Niche] : [] })}
      />
      <OptionPill
        label="Followers"
        anyLabel="Any size"
        options={FOLLOWER_BUCKETS}
        value={filters.followers}
        onPick={(v) => go({ followers: v as SearchFilters["followers"] })}
      />
      <button type="button" onClick={() => go({ collab: !filters.collab })} className={pill(filters.collab)} aria-pressed={filters.collab}>
        Open to collaborations
      </button>

      <MoreButton count={more} filters={filters} />

      {any && (
        <Link href={`/creators${toQueryString({ ...EMPTY, q: filters.q })}`} className="flex h-9 shrink-0 items-center gap-1 px-2 text-sm font-semibold text-muted hover:text-ink">
          <X size={14} /> Clear
        </Link>
      )}
    </div>
  );
}

const EMPTY: SearchFilters = {
  q: null,
  city: null,
  niches: [],
  skills: [],
  langs: [],
  followers: null,
  collab: false,
  verified: false,
  sort: "audience",
  page: 1,
};

function pill(on: boolean) {
  return `relative flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap transition ${
    on ? "border-ink bg-ink text-white" : "border-line bg-card text-ink hover:bg-sunken"
  }`;
}

/**
 * A filter pill that opens a short list you can search, so a long list (60+ cities) never fills
 * the screen. A panel under the pill on wider screens, a sheet at the bottom on phones.
 */
export function OptionPill({
  label,
  icon,
  anyLabel,
  options,
  value,
  shown,
  onPick,
}: {
  label: string;
  icon?: React.ReactNode;
  anyLabel: string;
  options: readonly (readonly [string, string, ...unknown[]])[];
  value: string | null;
  shown?: string | null;
  onPick: (value: string | null) => void;
}) {
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDetailsElement | null>(null);
  const current = shown !== undefined ? shown : value ? (options.find(([v]) => v === value)?.[1] ?? null) : null;
  const searchable = options.length > 8;
  const words = q.trim().toLowerCase();
  // Names that start with what you typed come first ("pu" → Pune before Alappuzha).
  const list = words
    ? options
        .filter(([, l]) => l.toLowerCase().includes(words))
        .sort((a, b) => Number(!a[1].toLowerCase().startsWith(words)) - Number(!b[1].toLowerCase().startsWith(words)))
    : options;
  const pick = (v: string | null) => {
    const details = ref.current ?? null;
    if (details) details.open = false;
    setQ("");
    onPick(v);
  };
  const row = (on: boolean) =>
    `flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${on ? "font-semibold text-ink" : "text-ink"} hover:bg-sunken`;

  return (
    <Dropdown
      className="group shrink-0 sm:relative"
      // While its list is open, the pill turns black so it's clear which filter you're picking.
      summaryClassName={`${pill(!!current)} cursor-pointer list-none group-open:border-ink group-open:bg-ink group-open:text-white [&::-webkit-details-marker]:hidden`}
      summary={
        <span ref={(el) => void (ref.current = el?.closest("details") ?? null)} className="flex items-center gap-1.5">
          {icon}
          {current ?? label}
          <ChevronDown size={14} className="opacity-60 transition-transform group-open:rotate-180" />
        </span>
      }
    >
      <button
        type="button"
        aria-label="Close"
        onClick={() => ref.current && (ref.current.open = false)}
        className="fixed inset-0 z-40 bg-black/30 sm:hidden"
      />
      <div className="fixed inset-x-0 bottom-0 z-50 flex max-h-[75dvh] flex-col rounded-t-3xl bg-card shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:mt-2 sm:max-h-none sm:w-72 sm:rounded-2xl sm:border sm:border-line">
        <p className="px-4 pt-4 pb-2 text-base font-semibold sm:hidden">{label}</p>
        {searchable && (
          <div className="relative px-3 pt-1 pb-2 sm:pt-3">
            <Search size={15} className="pointer-events-none absolute top-1/2 left-6 -translate-y-1/2 text-muted sm:mt-1" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (list[0]) pick(list[0][0]);
                }
              }}
              placeholder={`Search ${label.toLowerCase()}`}
              aria-label={`Search ${label.toLowerCase()}`}
              className="h-10 w-full rounded-full border border-line bg-surface pr-3 pl-9 text-sm outline-none focus:border-field [&::-webkit-search-cancel-button]:hidden"
            />
          </div>
        )}
        <ul className="overflow-y-auto overscroll-contain px-2 pb-2 sm:max-h-72" role="listbox" aria-label={label}>
          {!words && (
            <li>
              <button type="button" onClick={() => pick(null)} className={row(!value)} role="option" aria-selected={!value}>
                {anyLabel} {!value && <Check size={15} />}
              </button>
            </li>
          )}
          {list.map(([v, l]) => (
            <li key={v}>
              <button type="button" onClick={() => pick(v)} className={row(v === value)} role="option" aria-selected={v === value}>
                {l} {v === value && <Check size={15} />}
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No match for “{q}”</li>}
        </ul>
      </div>
    </Dropdown>
  );
}

/** "More": opens a modal (full screen on phones) with the rarely used filters. */
function MoreButton({ count, filters }: { count: number; filters: SearchFilters }) {
  const dialog = useModalDialog();
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={pill(count > 0)}>
        <SlidersHorizontal size={14} /> More
        {count > 0 && <span className="ml-0.5 rounded-full bg-brand px-1.5 text-xs leading-5 font-semibold text-ink tabular-nums">{count}</span>}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="more-filters-title"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto h-dvh max-h-none w-full max-w-none bg-card p-0 text-ink backdrop:bg-black/40 backdrop:backdrop-blur-[2px] sm:h-fit sm:max-h-[85dvh] sm:w-[min(560px,calc(100vw-32px))] sm:rounded-2xl sm:shadow-2xl"
      >
        <MoreFilters filters={filters} close={() => dialog.current?.close()} />
      </dialog>
    </>
  );
}

function MoreFilters({ filters, close }: { filters: SearchFilters; close: () => void }) {
  return (
    <form method="get" action="/creators" className="flex h-full flex-col sm:h-auto sm:max-h-[85dvh]">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 id="more-filters-title" className="text-lg font-semibold">
          More filters
        </h2>
        <button type="button" aria-label="Close" onClick={close} className="btn-ghost h-9 w-9 px-0">
          <X size={18} />
        </button>
      </div>
      {/* Keep what's already picked in the bar. */}
      {filters.q && <input type="hidden" name="q" value={filters.q} />}
      {filters.city && <input type="hidden" name="city" value={filters.city} />}
      {filters.niches.length > 0 && <input type="hidden" name="niche" value={filters.niches.join(",")} />}
      {filters.followers && <input type="hidden" name="followers" value={filters.followers} />}
      {filters.collab && <input type="hidden" name="collab" value="1" />}
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-5 py-5">
        <ChipPicker label="Skills" name="skill" options={SKILLS} selected={filters.skills} />
        <ChipPicker label="Language" name="lang" options={LANGUAGES} selected={filters.langs} />
        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-2">Sort by</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["audience", "Most relevant"],
                ["followers", "Biggest audience"],
                ["views", "Most views"],
                ["newest", "Newest first"],
              ] as const
            ).map(([v, l]) => (
              <label key={v} className="cursor-pointer">
                <input type="radio" name="sort" value={v} defaultChecked={filters.sort === v} className="peer sr-only" />
                <span className="inline-flex h-9 items-center rounded-full border border-line bg-card px-4 text-sm text-ink transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:font-semibold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-field hover:border-field">
                  {l}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line p-3 text-sm font-medium">
          <input type="checkbox" name="verified" value="1" defaultChecked={filters.verified} className="h-[18px] w-[18px] accent-[var(--brand)]" />
          Only verified YouTube channels
        </label>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4 pb-[max(env(safe-area-inset-bottom),16px)]">
        <a href={`/creators${toQueryString({ ...filters, skills: [], langs: [], verified: false, sort: "audience", page: 1 })}`} className="btn-ghost px-3">
          Clear
        </a>
        <button type="submit" className="btn-primary">
          Show creators
        </button>
      </div>
    </form>
  );
}
