"use client";

import { useEffect } from "react";
import { type SeenWhere, addSeen, seenCookie } from "@/lib/people/seen";

/** Remembers which suggested people were shown, for this browser session only, so the next page shows others first. */
export function SeenPeople({ ids, where }: { ids: string[]; where: SeenWhere }) {
  const key = ids.join(".");
  useEffect(() => {
    if (!key) return;
    const name = seenCookie(where);
    const now = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`))?.split("=")[1];
    document.cookie = `${name}=${addSeen(now, key.split("."))}; path=/; SameSite=Lax`;
  }, [key, where]);
  return null;
}
