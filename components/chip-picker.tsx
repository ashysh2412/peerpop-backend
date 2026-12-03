"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * Pick several values from a long list. Shows only what's picked (removable chips) and an
 * "Add" button that opens a search over the rest. The picks submit as hidden inputs with `name`,
 * exactly like the old checkbox wall, so the server action doesn't change.
 */
export function ChipPicker({
  label,
  name,
  options,
  selected: initial,
  error,
  max,
  addText,
}: {
  label: string;
  name: string;
  options: readonly (readonly [string, string])[];
  selected: readonly string[];
  error?: string;
  max?: number;
  /** The Add button's text before anything is picked, e.g. "Add a role". */
  addText?: string;
}) {
  const [selected, setSelected] = useState<string[]>([...initial]);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const anchor = useRef<HTMLInputElement>(null);
  const first = useRef(true);
  const labelOf = new Map(options.map(([v, t]) => [v, t]));
  const full = max !== undefined && selected.length >= max;
  const matches = options.filter(([v, t]) => !selected.includes(v) && t.toLowerCase().includes(q.trim().toLowerCase()));

  // Tell the form something changed (hidden inputs don't fire events on their own), so its Save bar shows.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    anchor.current?.dispatchEvent(new Event("input", { bubbles: true }));
  }, [selected]);

  const add = (v: string) => {
    if (full) return;
    setSelected((s) => (s.includes(v) ? s : [...s, v]));
    setQ("");
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="label mb-1.5">
        {label}
        {max !== undefined && <span className="ml-1.5 font-normal text-muted tabular-nums">{selected.length} of {max}</span>}
      </legend>
      <div className="flex flex-wrap items-center gap-2">
        {selected.map((v) => (
          <span key={v} className="chip-strong gap-1 pr-1">
            {labelOf.get(v) ?? v}
            <button
              type="button"
              onClick={() => setSelected((s) => s.filter((x) => x !== v))}
              aria-label={`Remove ${labelOf.get(v) ?? v}`}
              className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-brand/30"
            >
              <X size={13} />
            </button>
          </span>
        ))}
        {!full && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-field px-3 text-sm font-medium text-muted transition-colors hover:border-ink hover:text-ink"
          >
            <Plus size={14} /> {selected.length ? "Add" : (addText ?? `Add ${label.toLowerCase()}`)}
          </button>
        )}
      </div>
      {open && !full && (
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3">
          <input
            type="search"
            value={q}
            autoFocus
            data-ignore-dirty
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (matches[0]) add(matches[0][0]);
              }
              if (e.key === "Escape") setOpen(false);
            }}
            placeholder={`Search ${label.toLowerCase()}`}
            aria-label={`Search ${label.toLowerCase()}`}
            className="input h-10 text-sm"
          />
          <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">
            {matches.length === 0 ? (
              <p className="text-sm text-muted">No match.</p>
            ) : (
              matches.map(([v, t]) => (
                <button key={v} type="button" onClick={() => add(v)} className="chip h-8 px-3 text-sm text-ink transition-colors hover:bg-line">
                  <Plus size={13} /> {t}
                </button>
              ))
            )}
          </div>
          <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm self-end">
            Done
          </button>
        </div>
      )}
      <input ref={anchor} type="hidden" />
      {selected.map((v) => (
        <input key={v} type="hidden" name={name} value={v} />
      ))}
      {error && <p className="text-sm text-danger">{error}</p>}
    </fieldset>
  );
}
