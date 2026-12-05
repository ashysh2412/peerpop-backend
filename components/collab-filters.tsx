"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { CITIES, NICHES, SKILLS } from "@/lib/catalog";
import { COLLAB_TYPES } from "@/lib/collabs/structure";
import { OptionPill } from "./creator-filters";

type F = { city: string | null; role: string | null; niche: string | null; type?: string | null };

const TYPE_OPTIONS = COLLAB_TYPES.map(([v, label, emoji]) => [v, `${emoji} ${label}`] as const);

/** City, role and niche on the Collabs page: searchable pills that apply as soon as you pick. */
export function CollabFilters({ filters }: { filters: F }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const go = (patch: Partial<F>) => {
    const next = { ...filters, ...patch };
    const q = new URLSearchParams();
    for (const k of ["type", "city", "role", "niche"] as const) if (next[k]) q.set(k, next[k]!);
    startTransition(() => router.push(q.size ? `/collabs?${q}` : "/collabs", { scroll: false }));
  };
  const any = filters.type || filters.city || filters.role || filters.niche;
  return (
    <div className={`-mx-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 ${pending ? "opacity-60" : ""}`}>
      <OptionPill label="Collab type" anyLabel="Any type" options={TYPE_OPTIONS} value={filters.type ?? null} onPick={(v) => go({ type: v })} />
      <OptionPill label="City" anyLabel="Anywhere" options={CITIES} value={filters.city} onPick={(v) => go({ city: v })} />
      <OptionPill label="Role needed" anyLabel="Any role" options={SKILLS} value={filters.role} onPick={(v) => go({ role: v })} />
      <OptionPill label="Niche" anyLabel="Any niche" options={NICHES} value={filters.niche} onPick={(v) => go({ niche: v })} />
      {any && (
        <Link href="/collabs" className="flex h-9 shrink-0 items-center gap-1 px-2 text-sm font-semibold text-muted hover:text-ink">
          <X size={14} /> Clear
        </Link>
      )}
    </div>
  );
}
