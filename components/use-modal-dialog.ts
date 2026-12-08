"use client";

import { useEffect, useRef } from "react";

/**
 * A ref for a <dialog> opened with showModal(). Next.js keeps pages you left in the background
 * (hidden, not removed), so a popup still open when you leave would keep its "page can't scroll"
 * lock on every other page. Closing it when its page goes away prevents that.
 */
export function useModalDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    return () => d?.close();
  }, []);
  return ref;
}
