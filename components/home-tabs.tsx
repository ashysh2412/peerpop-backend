"use client";

import { type ReactNode, useState } from "react";

// The chosen tab is brand yellow here: these two tabs are the main switch on Home.
const ACTIVE = "tab bg-brand font-semibold text-ink shadow-[0_1px_2px_rgba(16,15,25,0.12)] hover:text-ink";

/** Feed and Collabs on Home. Both are already loaded, so switching is instant. */
export function HomeTabs({ initial, collabCount, feed, collabs }: { initial: "feed" | "collabs"; collabCount: number; feed: ReactNode; collabs: ReactNode }) {
  const [tab, setTab] = useState(initial);

  function show(next: "feed" | "collabs") {
    setTab(next);
    // Keep the address in step, so refresh and Back land on the same tab.
    window.history.replaceState(null, "", next === "collabs" ? "/home?tab=collabs" : "/home");
  }

  const onCollabs = tab === "collabs";
  return (
    <>
      {/* Pinned under the 64px header on a page-coloured strip; posts slide under it. */}
      <div className="sticky top-16 z-20 -mx-1 -my-2 bg-surface px-1 py-2">
      <nav className="tabs w-full border border-line bg-card!">
        <button type="button" onClick={() => show("feed")} className={`flex-1 text-center ${onCollabs ? "tab" : ACTIVE}`}>
          Feed
        </button>
        <button type="button" onClick={() => show("collabs")} className={`flex flex-1 items-center justify-center gap-1.5 ${onCollabs ? ACTIVE : "tab"}`}>
          Collabs
          {collabCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-xs font-bold text-brand tabular-nums">{collabCount}</span>
          )}
        </button>
      </nav>
      </div>
      <div className={onCollabs ? "hidden" : "contents"}>{feed}</div>
      <div className={onCollabs ? "contents" : "hidden"}>{collabs}</div>
    </>
  );
}
