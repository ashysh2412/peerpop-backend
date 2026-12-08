"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Safety net so a page can never stay frozen: after every page change, any popup or chat
 * scroll-lock that isn't actually on screen (Next.js keeps pages you left hidden) is released.
 */
export function ScrollGuard() {
  const pathname = usePathname();
  useEffect(() => {
    const release = () => {
      for (const d of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) {
        if (!d.checkVisibility?.()) d.close();
      }
      const chatShown = [...document.querySelectorAll<HTMLElement>("[data-chat-screen]")].some((c) => c.checkVisibility?.() ?? true);
      if (!chatShown) document.documentElement.classList.remove("chat-open");
    };
    release();
    // Hidden pages are switched a moment after the address changes, so check once more.
    const t = setTimeout(release, 300);
    return () => clearTimeout(t);
  }, [pathname]);
  return null;
}
