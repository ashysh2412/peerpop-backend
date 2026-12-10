"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Sends one Spotlight activity row. Never blocks or breaks the page. */
export function trackSpotlight(event: string, kind: "view" | "profile_click" | "card_download", target?: string) {
  try {
    void fetch("/spotlight/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, kind, target }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

/** Counts this member as having seen the Spotlight post (once per browser session per Spotlight). */
export function SpotlightSeen({ eventId }: { eventId: string }) {
  useEffect(() => {
    const key = `spotlight-seen:${eventId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    trackSpotlight(eventId, "view");
  }, [eventId]);
  return null;
}

/** A link to a featured creator's profile that counts the visit. */
export function SpotlightProfileLink({ eventId, userId, href, className, children }: { eventId: string; userId: string; href: string; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={className} onClick={() => trackSpotlight(eventId, "profile_click", userId)}>
      {children}
    </Link>
  );
}
