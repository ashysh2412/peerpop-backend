"use client";

import { useEffect } from "react";

/** Opened from the Creative Ideas email: scrolls to whichever copy of the card is on screen (phone or laptop). */
export function CreativeIdeaScroll() {
  useEffect(() => {
    const card = [...document.querySelectorAll<HTMLElement>("[data-creative-idea]")].find((el) => el.offsetParent !== null);
    card?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);
  return null;
}
