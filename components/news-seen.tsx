"use client";

import { useEffect } from "react";
import { SEEN_COOKIE } from "@/lib/news/rules";

/** Remembers when this browser last opened Creator News, so Home's "NEW" count starts again from zero. */
export function NewsSeen() {
  useEffect(() => {
    document.cookie = `${SEEN_COOKIE}=${encodeURIComponent(new Date().toISOString())}; path=/; max-age=${60 * 60 * 24 * 180}; samesite=lax`;
  }, []);
  return null;
}
