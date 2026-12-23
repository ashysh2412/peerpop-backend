"use client";

import { type ReactNode, useState } from "react";

// The chosen tab is brand yellow here: these tabs are the main switch on Home.
const ACTIVE = "tab bg-brand font-semibold text-ink shadow-[0_1px_2px_rgba(16,15,25,0.12)] hover:text-ink";

type Tab = "feed" | "collabs" | "brands" | "news";
// Plain /home is the feed; the other tabs are named in the address so refresh stays on them.
const address = (base: string, t: Tab) => (t === "feed" ? base : `${base}?tab=${t}`);

/** Feed, Collabs and Brand Collabs on Home. All are already loaded, so switching is instant. */
export function HomeTabs({
  initial,
  collabCount,
  brandCount = 0,
  feed,
  collabs,
  brands,
  base = "/home",
  brandsLabel = "Brand Collabs",
  news,
}: {
  /** Where the tabs live: /home for creators, /brand for brands and agencies. */
  base?: string;
  brandsLabel?: string;
  initial: Tab;
  collabCount: number;
  /** Open brand collabs this creator hasn't said "I'm in" to yet. */
  brandCount?: number;
  feed: ReactNode;
  collabs: ReactNode;
  brands: ReactNode;
  news?: ReactNode;
}) {
  const [tab, setTab] = useState<Tab>(initial);

  function show(next: Tab) {
    setTab(next);
    // Keep the address in step, so refresh and Back land on the same tab.
    window.history.replaceState(null, "", address(base, next));
  }

  // Three tabs share one row on a 360px phone, so they shrink their padding and text a touch there.
  const cls = (t: Tab, extra = "") => `${tab === t ? ACTIVE : "tab"} flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-1 text-[13px] sm:px-4 sm:text-sm ${extra}`;
  return (
    <>
      {/* Pinned under the 64px header on a page-coloured strip; posts slide under it. */}
      <div className="sticky top-16 z-20 -mx-1 -my-2 bg-surface px-1 py-2">
      <nav className="tabs w-full border border-line bg-card!">
        <button type="button" onClick={() => show("feed")} className={cls("feed")}>
          Feed
        </button>
        <button type="button" onClick={() => show("collabs")} className={cls("collabs")}>
          Collabs
          {collabCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-xs font-bold text-brand tabular-nums">{collabCount}</span>
          )}
        </button>
        <button type="button" onClick={() => show("brands")} className={cls("brands")}>
          {news ? "Brands" : brandsLabel}
          {brandCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-xs font-bold text-brand tabular-nums">{brandCount}</span>
          )}
        </button>
        {news && (
          <button type="button" onClick={() => show("news")} className={cls("news")}>
            News
            <span className="h-2 w-2 rounded-full bg-notify" />
          </button>
        )}
      </nav>
      </div>
      <div className={tab === "feed" ? "contents" : "hidden"}>{feed}</div>
      <div className={tab === "collabs" ? "contents" : "hidden"}>{collabs}</div>
      <div className={tab === "brands" ? "contents" : "hidden"}>{brands}</div>
      {news && <div className={tab === "news" ? "contents" : "hidden"}>{news}</div>}
    </>
  );
}
