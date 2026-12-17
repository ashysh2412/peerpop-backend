"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Sends one Spotlight activity row. Never blocks or breaks the page. */
export function trackSpotlight(event: string, kind: "view" | "profile_click" | "card_download" | "page_view" | "video_play" | "connect", target?: string) {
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

/** Counts a visit to a Spotlight edition page (once per browser session per edition). */
export function SpotlightPageSeen({ eventId }: { eventId: string }) {
  useEffect(() => {
    const key = `spotlight-page:${eventId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    trackSpotlight(eventId, "page_view");
  }, [eventId]);
  return null;
}

/**
 * Wraps a featured creator's video and Connect button on the Spotlight page: the first tap on
 * the video counts as a play, and sending a Connect request counts as a connect from Spotlight.
 */
export function SpotlightTracked({ eventId, userId, kind, className, children }: { eventId: string; userId: string; kind: "video_play" | "connect"; className?: string; children: React.ReactNode }) {
  const [done, setDone] = useState(false);
  const count = () => {
    if (kind === "video_play" && done) return;
    setDone(true);
    trackSpotlight(eventId, kind, userId);
  };
  return kind === "connect" ? (
    <div className={className} onSubmitCapture={count}>
      {children}
    </div>
  ) : (
    <div className={className} onClickCapture={count}>
      {children}
    </div>
  );
}
