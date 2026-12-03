"use client";

import { ArrowRight, Lock, Search, Users, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { joinGroup } from "@/app/groups/actions";
import type { GroupSummary } from "@/lib/groups/data";
import { Avatar } from "./avatar";
import { GroupBadge, GroupCover, groupRelation } from "./group-badge";

export type GroupCardData = GroupSummary & {
  faces: { name: string; photo_path: string | null }[];
  /** "Active 2 days ago", worked out on the server so it matches on both sides. */
  active: string | null;
};

type Tab = "all" | "mine" | "discover";
const TAB_ON = "tab bg-brand font-semibold text-ink hover:text-ink";

/** Search and tabs over every group, as a grid of cards. */
export function GroupsBrowser({ groups }: { groups: GroupCardData[] }) {
  const [q, setQ] = useState("");
  const mineCount = groups.filter((g) => g.my_status === "member").length;
  const [tab, setTab] = useState<Tab>("all");

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return groups.filter((g) => {
      if (tab === "mine" && g.my_status !== "member") return false;
      if (tab === "discover" && g.my_status === "member") return false;
      return !needle || g.name.toLowerCase().includes(needle) || (g.about ?? "").toLowerCase().includes(needle);
    });
  }, [groups, q, tab]);

  const tabs: [Tab, string, number][] = [
    ["all", "All", groups.length],
    ["mine", "Your groups", mineCount],
    ["discover", "Discover", groups.length - mineCount],
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <nav className="tabs self-start border border-line bg-card!" aria-label="Which groups">
          {tabs.map(([key, label, n]) => (
            <button key={key} type="button" onClick={() => setTab(key)} className={tab === key ? TAB_ON : "tab"} aria-pressed={tab === key}>
              {label} <span className="ml-0.5 text-xs tabular-nums opacity-70">{n}</span>
            </button>
          ))}
        </nav>
        <label className="relative flex-1 sm:max-w-sm sm:ml-auto">
          <span className="sr-only">Search groups</span>
          <Search size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search groups"
            className="h-10 w-full rounded-full border border-line bg-card pr-10 pl-10 text-sm outline-none focus:border-field [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button type="button" aria-label="Clear search" onClick={() => setQ("")} className="absolute top-1/2 right-3 -translate-y-1/2 text-muted hover:text-ink">
              <X size={16} />
            </button>
          )}
        </label>
      </div>

      {shown.length === 0 ? (
        <div className="empty">
          <p className="font-semibold text-ink">{q ? `No groups match "${q}"` : tab === "mine" ? "You haven't joined a group yet" : "Nothing here yet"}</p>
          <p className="text-sm">{q ? "Try another word, or start this group yourself." : "Find one under Discover, or start your own."}</p>
          <Link href="/groups/new" className="btn-primary btn-sm mt-1">
            Start a group
          </Link>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((g) => (
            <GroupCard key={g.id} group={g} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** The whole card opens the group; Join / Ask to join sits on top of that link. */
function GroupCard({ group: g }: { group: GroupCardData }) {
  const isPrivate = g.join_type === "approval";
  return (
    <li className="card-link group relative flex flex-col overflow-hidden">
      <GroupCover relation={groupRelation(g)} className="h-14 sm:h-16" />
      <div className="flex flex-1 flex-col gap-3 px-5 pb-5">
        <GroupBadge name={g.name} size={56} className="relative -mt-7 ring-4 ring-card" />
        <div className="flex flex-col gap-1">
          <Link href={`/groups/${g.slug}`} className="flex items-center gap-1.5 text-lg leading-snug font-semibold after:absolute after:inset-0">
            <span className="truncate">{g.name}</span>
          </Link>
          <p className="flex items-center gap-1 text-xs font-medium text-muted">
            {isPrivate ? (
              <>
                <Lock size={12} /> Private · ask to join
              </>
            ) : (
              "Open group · anyone can join"
            )}
          </p>
          {g.about && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{g.about}</p>}
        </div>
        <div className="mt-auto flex items-center gap-3 border-t border-line pt-3">
          {g.faces.length > 0 ? (
            <span className="flex -space-x-2">
              {g.faces.map((f, i) => (
                <span key={i} className="rounded-full ring-2 ring-card">
                  <Avatar path={f.photo_path} name={f.name} size={26} />
                </span>
              ))}
            </span>
          ) : (
            <Users size={16} className="text-muted" />
          )}
          <p className="min-w-0 flex-1 text-xs leading-tight text-muted">
            <span className="block font-semibold text-ink tabular-nums">
              {g.member_count} {g.member_count === 1 ? "member" : "members"}
            </span>
            {g.active && <span className="block truncate">Active {g.active}</span>}
          </p>
          <div className="relative z-10 shrink-0">
            <GroupAction group={g} />
          </div>
        </div>
      </div>
    </li>
  );
}

function GroupAction({ group: g }: { group: GroupCardData }) {
  // The cover label already says Your group / Joined / Requested; the corner says what you can do next.
  if (g.my_status === "member")
    return (
      <span className="flex items-center gap-1 text-sm font-semibold text-ink">
        Open <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
      </span>
    );
  if (g.my_status === "pending") return <span className="text-xs font-medium text-muted">Waiting for an admin</span>;
  return (
    <form action={joinGroup}>
      <input type="hidden" name="group_id" value={g.id} />
      <button className="btn-primary btn-sm">{g.join_type === "open" ? "Join" : "Ask to join"}</button>
    </form>
  );
}
