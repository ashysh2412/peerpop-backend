"use client";

import { Check, Info, Radar } from "lucide-react";
import { useState } from "react";

export type RadarBrand = { name: string; niche: string; seen: string };

const NICHES = ["All", "Beauty", "Fashion", "Food", "Tech", "Travel", "Fitness"];

/** Brands seen paying creators on Instagram lately. Not on Peerpop: names only, no logos, no deals. */
export function BrandsRadar({ brands, interested = [] }: { brands: RadarBrand[]; interested?: string[] }) {
  const [niche, setNiche] = useState("All");
  const [mine, setMine] = useState<Set<string>>(new Set(interested));
  const [all, setAll] = useState(false);
  const matching = brands.filter((b) => niche === "All" || b.niche === niche);
  const shown = all ? matching : matching.slice(0, 6);
  const toggle = (n: string) =>
    setMine((s) => {
      const next = new Set(s);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });

  return (
    <section className="card flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-brand" aria-hidden>
          <Radar size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">Brands working with creators</h2>
          <p className="mt-0.5 text-sm text-muted">Brands that did paid posts with Indian creators on Instagram lately.</p>
        </div>
      </div>

      <p className="flex items-start gap-2 rounded-xl bg-brand-soft px-3 py-2.5 text-sm text-brand-ink">
        <Info size={16} className="mt-0.5 shrink-0" />
        <span>
          <span className="font-semibold">Not on Peerpop yet.</span> This is not an offer from them. Tap &quot;I&apos;d work with them&quot; and we&apos;ll invite them to Peerpop.
        </span>
      </p>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {NICHES.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setNiche(n)}
            className={`h-8 shrink-0 rounded-full border px-3.5 text-sm font-semibold ${
              niche === n ? "border-ink bg-ink text-brand" : "border-line bg-card text-ink hover:bg-surface"
            }`}
          >
            {n}
          </button>
        ))}
      </div>

      <ul className="flex flex-col divide-y divide-line">
        {shown.map((b) => {
          const on = mine.has(b.name);
          return (
            <li key={b.name} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-base font-bold text-ink ring-1 ring-line" aria-hidden>
                {b.name.charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{b.name}</p>
                <p className="truncate text-xs text-muted">
                  {b.niche} · paid posts {b.seen}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggle(b.name)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold sm:px-3.5 sm:text-sm ${
                  on ? "bg-brand-soft text-brand-ink" : "border border-ink bg-card text-ink hover:bg-surface"
                }`}
              >
                {on ? (
                  <>
                    <Check size={15} strokeWidth={3} /> Interested
                  </>
                ) : (
                  "I'd work with them"
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {!all && matching.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="btn-secondary self-center">
          See all {matching.length} brands
        </button>
      )}

      <p className="border-t border-line pt-3 text-xs text-muted">
        From public sponsored posts. Updated every week. Brand names belong to their owners.
      </p>
    </section>
  );
}
