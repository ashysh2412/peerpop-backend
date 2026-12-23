import { ChevronRight, Eye, LayoutGrid, MessageCircle, Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CollabIcon } from "./brand-icons";
import type { Suggestion } from "@/lib/feed/data";
import { Avatar } from "./avatar";

/**
 * The top of the Home feed in one card: a greeting, then who joined most recently as a row of
 * round photos (swipe sideways for more), so the page opens with people. `children` (who's waiting for
 * your reply) goes at the bottom of the same card, so Home opens with one box instead of two.
 */
export function HomeHeader({
  firstName,
  people,
  newViews = 0,
  children,
}: {
  firstName: string;
  people: Suggestion[];
  /** People who viewed my profile since I last looked: a yellow line under the greeting. */
  newViews?: number;
  children?: ReactNode;
}) {
  return (
    <section className="card overflow-hidden">
      <div className="px-5 pt-5">
        <h1 className="truncate text-2xl font-semibold tracking-tight">Hey {firstName} 👋</h1>
      </div>
      {newViews > 0 && (
        <div className="px-5 pt-3">
          <Link
            href="/profile-views"
            className="flex items-center gap-3 rounded-2xl bg-brand px-4 py-3 text-sm font-semibold text-ink transition hover:brightness-95"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-brand">
              <Eye size={16} />
            </span>
            <span className="min-w-0 flex-1">
              {newViews === 1 ? "1 new person viewed your profile" : `${newViews} new people viewed your profile`}
            </span>
            <span className="flex shrink-0 items-center gap-0.5">
              See who <ChevronRight size={16} />
            </span>
          </Link>
        </div>
      )}
      {people.length > 0 && (
        <div className="py-4">
          <div className="flex items-center justify-between px-5">
            <h2 className="text-sm font-semibold">Just joined</h2>
            <Link href="/creators" className="text-sm font-semibold text-brand-ink hover:underline">
              See all
            </Link>
          </div>
          <div className="mt-2 flex snap-x gap-3 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
            {people.map((p) => (
              <Link
                key={p.user_id}
                href={`/creators/${p.handle}`}
                className="group flex w-[72px] shrink-0 snap-start flex-col items-center gap-1.5 text-center"
              >
                <span className="rounded-full p-[2px] ring-1 ring-line transition group-hover:ring-brand">
                  <Avatar path={p.photo_path} name={p.display_name} size={60} />
                </span>
                <span className="w-full truncate text-xs font-medium">{p.display_name.split(" ")[0]}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
      {children}
    </section>
  );
}

/** Shortcuts under the left column, so it doesn't end in empty space. */
export function QuickLinks() {
  const links = [
    { href: "/messages", icon: MessageCircle, label: "Messages" },
    { href: "/network", icon: Users, label: "My network" },
    { href: "/groups", icon: LayoutGrid, label: "Groups" },
    { href: "/collabs?mine=1", icon: CollabIcon, label: "My projects" },
  ];
  return (
    <nav aria-label="Shortcuts" className="card flex flex-col p-2">
      {links.map(({ href, icon: Icon, label }) => (
        <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sunken">
          <Icon size={17} className="text-muted" /> {label}
        </Link>
      ))}
    </nav>
  );
}
