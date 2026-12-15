"use client";

import { useState } from "react";

/** Category chips over a post's Connect row: one category's creators show at a time. */
export function CreatorGroupTabs({
  labels,
  children,
}: {
  labels: string[];
  children: React.ReactNode[];
}) {
  const [open, setOpen] = useState(0);
  return (
    <>
      <div
        role="tablist"
        className="flex gap-1.5 overflow-x-auto px-3 pt-2.5 pb-2.5 sm:px-4 [scrollbar-width:none]"
      >
        {labels.map((label, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={open === i}
            onClick={() => setOpen(i)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold whitespace-nowrap ${
              open === i
                ? "border-ink bg-ink text-brand"
                : "border-ink bg-white text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {children.map((child, i) => (
        <div key={i} role="tabpanel" hidden={open !== i}>
          {child}
        </div>
      ))}
    </>
  );
}
