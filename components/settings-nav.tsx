"use client";

import { Ban, Camera, KeyRound, Link2, Mail, Phone, PlaySquare, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "./avatar";
import { YouTubeIcon } from "./brand-icons";

type Item = { id: string; label: string; icon: (p: { size: number }) => React.ReactNode };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "Your profile",
    items: [
      { id: "photo", label: "Photo", icon: Camera },
      { id: "profile", label: "Details", icon: UserRound },
      { id: "videos", label: "Pinned videos", icon: PlaySquare },
    ],
  },
  {
    title: "Channels",
    items: [
      { id: "youtube", label: "YouTube", icon: (p) => <YouTubeIcon size={p.size} /> },
      { id: "platforms", label: "Links", icon: Link2 },
    ],
  },
  {
    title: "Account",
    items: [
      { id: "contact", label: "Contact details", icon: Phone },
      { id: "emails", label: "Emails", icon: Mail },
      { id: "blocked", label: "Blocked", icon: Ban },
    ],
  },
];
const IDS = GROUPS.flatMap((g) => g.items.map((i) => i.id));

// Phones: a pinned row of pills; wide: a list. Either way the current one is black, like every other selected tab.
const ITEM =
  "flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm whitespace-nowrap transition-colors lg:gap-2.5 lg:rounded-xl lg:px-3";
const ON = "bg-ink font-semibold text-white";
const OFF = "font-medium text-muted hover:bg-sunken hover:text-ink";

export type SettingsMe = { handle: string; name: string; photo: string | null };

/**
 * The settings menu. On Edit profile, tapping an entry glides to that section, and the menu follows
 * your scroll to mark the section you're in. Sections that aren't on the page (Blocked, when you've
 * blocked nobody) are left out.
 */
export function SettingsNav({ current, me }: { current: "profile" | "password"; me: SettingsMe | null }) {
  const onProfile = current === "profile";
  const [active, setActive] = useState<string | null>(null);
  const [present, setPresent] = useState<Set<string> | null>(null);
  // While a tap is gliding the page, scrolling past other sections shouldn't flicker the menu.
  const gliding = useRef(false);
  const row = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!onProfile) return;
    const els = IDS.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    // Reading the page once on load: which sections exist, and which one the address points at.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPresent(new Set(els.map((e) => e.id)));
    const fromHash = window.location.hash.slice(1);
    if (IDS.includes(fromHash)) setActive(fromHash);
    // The section crossing a line a third of the way down the screen is the one you're reading.
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        if (gliding.current) return;
        const first = IDS.find((id) => seen.get(id));
        if (first) setActive(first);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [onProfile]);

  // Phones: keep the current pill in view in the sideways row.
  useEffect(() => {
    if (!active || !row.current || window.matchMedia("(min-width: 1024px)").matches) return;
    const pill = row.current.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!pill) return;
    const r = row.current;
    r.scrollTo({ left: pill.offsetLeft - (r.clientWidth - pill.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  function glide(e: React.MouseEvent, id: string) {
    const target = document.getElementById(id);
    if (!onProfile || !target || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setActive(id);
    gliding.current = true;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
    // Smooth scrolling has no reliable "done" event everywhere; it settles well within this.
    window.setTimeout(() => (gliding.current = false), 900);
  }

  const base = onProfile ? "" : "/settings/profile";
  return (
    <nav
      ref={row}
      aria-label="Settings"
      className="sticky top-16 z-20 -mx-4 flex min-w-0 gap-1 overflow-x-auto border-b border-line bg-surface/95 px-4 py-2 backdrop-blur [scrollbar-width:none] lg:top-24 lg:mx-0 lg:flex-col lg:gap-5 lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
    >
      {me && (
        <Link href={`/creators/${me.handle}`} className="card hidden items-center gap-3 p-3 transition-shadow hover:shadow-[0_8px_24px_rgba(16,15,25,0.08)] lg:flex">
          <Avatar path={me.photo} name={me.name} size={40} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{me.name}</span>
            <span className="block truncate text-xs text-muted">@{me.handle}</span>
          </span>
        </Link>
      )}
      {GROUPS.map((g) => (
        <div key={g.title} className="flex gap-1 lg:flex-col">
          <p className="hidden px-3 pb-1 text-xs font-semibold tracking-wide text-muted uppercase lg:block">{g.title}</p>
          {g.items
            .filter((i) => !present || present.has(i.id))
            .map(({ id, label, icon: Icon }) => {
              const on = onProfile && active === id;
              return (
                <Link
                  key={id}
                  data-id={id}
                  href={`${base}#${id}`}
                  onClick={(e) => glide(e, id)}
                  aria-current={on ? "true" : undefined}
                  className={`${ITEM} ${on ? ON : OFF}`}
                >
                  <Icon size={16} /> {label}
                </Link>
              );
            })}
          {g.title === "Account" && (
            <Link href="/settings/password" aria-current={current === "password" ? "page" : undefined} className={`${ITEM} ${current === "password" ? ON : OFF}`}>
              <KeyRound size={16} /> Password
            </Link>
          )}
        </div>
      ))}
    </nav>
  );
}
