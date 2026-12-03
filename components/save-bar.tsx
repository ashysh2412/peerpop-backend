"use client";

import { useEffect, useRef, useState } from "react";
import type { FormState } from "@/lib/profile/types";
import { FormMessage, SubmitButton } from "./ui";

/**
 * Put inside a settings form. Nothing shows until you change a field; then a Save bar sticks to
 * the bottom of the screen until you save. So a long settings page has one yellow button at a time,
 * and only where there's something to save.
 */
export function SaveBar({ state, label = "Save changes" }: { state: FormState; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const mark = (e: Event) => {
      if ((e.target as HTMLElement | null)?.hasAttribute?.("data-ignore-dirty")) return;
      setDirty(true);
    };
    form.addEventListener("input", mark);
    form.addEventListener("change", mark);
    return () => {
      form.removeEventListener("input", mark);
      form.removeEventListener("change", mark);
    };
  }, []);

  // A successful save makes the form clean again; an error keeps the bar so you can retry.
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.ok) setDirty(false);
  }

  return (
    <div ref={ref} className={dirty ? "sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 md:bottom-4" : ""}>
      {dirty ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-card/95 p-3 pl-4 shadow-lg backdrop-blur">
          <span className="text-sm font-medium text-muted">{state.message && !state.ok ? <FormMessage state={state} /> : "Unsaved changes"}</span>
          <SubmitButton>{label}</SubmitButton>
        </div>
      ) : (
        <FormMessage state={state} />
      )}
    </div>
  );
}
