"use client";

import { Check, MessageCircle, MoreHorizontal, Search, UserMinus, UserPlus, UserRound, Users, X, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { acceptConnection, declineConnection, removeConnection } from "@/app/network/actions";
import { type NetworkTab, networkHref } from "@/lib/network/href";
import { Avatar } from "./avatar";
import { ConfirmForm } from "./confirm-form";
import { Dropdown } from "./dropdown";

/** Someone in your network, with labels already worked out on the server. */
export type NetworkPerson = {
  /** The connection row's id (for accept / decline / remove / withdraw). */
  id: string;
  handle: string;
  name: string;
  photo: string | null;
  /** "Pune · Editor" */
  meta: string;
  /** Niche labels, for the tags on a card. */
  niches: string[];
  /** "Since Nov 2026" (connected) or "Requested 2 days ago". */
  since: string;
  /** The note they sent with a request. */
  note?: string | null;
};

export type { NetworkTab };

/**
 * My network: who you're connected with, then who you've asked (waiting on them to accept),
 * with anyone asking you pinned on top. Search filters everything as you type.
 */
export function NetworkList({
  tab,
  connections,
  requests,
  sent,
  build,
}: {
  tab: NetworkTab;
  connections: NetworkPerson[];
  requests: NetworkPerson[];
  sent: NetworkPerson[];
  /** Shown instead of the empty message while I have no connections ("Build your network"). */
  build?: React.ReactNode;
}) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const match = (p: NetworkPerson) => !needle || `${p.name} ${p.handle} ${p.meta} ${p.niches.join(" ")}`.toLowerCase().includes(needle);

  const shownConnections = connections.filter(match).sort((a, b) => a.name.localeCompare(b.name));
  const shownRequests = requests.filter(match);
  const shownSent = sent.filter(match);

  const showConnected = tab !== "requested";
  const showRequested = tab !== "connected";
  const nothing =
    (showConnected ? shownConnections.length : 0) + (showRequested ? shownRequests.length + shownSent.length : 0) === 0;

  const tabs: [NetworkTab, string, number][] = [
    ["all", "All", connections.length + sent.length + requests.length],
    ["connected", "Connected", connections.length],
    ["requested", "Requested", sent.length + requests.length],
  ];

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="card flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="page-title">My network</h1>
            <p className="mt-1 text-sm text-muted">
              <b className="font-semibold text-ink tabular-nums">{connections.length}</b> connected
              <span className="mx-1.5">·</span>
              <b className="font-semibold text-ink tabular-nums">{sent.length}</b> waiting on them
              {requests.length > 0 && (
                <>
                  <span className="mx-1.5">·</span>
                  <b className="font-semibold text-ink tabular-nums">{requests.length}</b> asking you
                </>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            {/* Groups live here on phones (the bottom bar has Home, Discover, Network, Opportunities, Profile). */}
            <Link href="/groups" className="btn-secondary btn-sm">
              <LayoutGrid size={15} /> Groups
            </Link>
            <Link href="/creators" className="btn-secondary btn-sm">
              <UserPlus size={15} /> Find creators
            </Link>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <nav className="flex shrink-0 gap-1.5 overflow-x-auto [scrollbar-width:none]" aria-label="Show">
            {tabs.map(([key, label, n]) => (
              <Link
                key={key}
                href={networkHref(key)}
                scroll={false}
                aria-current={tab === key ? "page" : undefined}
                className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm sm:px-4 font-semibold transition-colors ${
                  tab === key ? "bg-ink text-white" : "bg-sunken text-ink hover:bg-line"
                }`}
              >
                {label}
                <span className={`tabular-nums ${tab === key ? "text-white/70" : "text-muted"}`}>{n}</span>
                {key === "requested" && requests.length > 0 && tab !== "requested" && (
                  <span className="h-2 w-2 rounded-full bg-notify" aria-label="Someone is asking to connect" />
                )}
              </Link>
            ))}
          </nav>
          <label className="relative flex-1">
            <span className="sr-only">Search your network</span>
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, city, skill or niche"
              className="h-10 w-full rounded-full border border-transparent bg-sunken pr-9 pl-10 text-sm outline-none focus:border-line focus:bg-card [&::-webkit-search-cancel-button]:hidden"
            />
            {q && (
              <button type="button" aria-label="Clear search" onClick={() => setQ("")} className="absolute top-1/2 right-3 -translate-y-1/2 text-muted hover:text-ink">
                <X size={16} />
              </button>
            )}
          </label>
        </div>
      </header>

      {/* Requests waiting on me come first; with no connections yet, people to connect with follow. */}
      {showRequested && shownRequests.length > 0 && (
        <Section title="Asking to connect with you" count={shownRequests.length}>
          <ul className="card divide-y divide-line overflow-hidden">
            {shownRequests.map((p) => (
              <IncomingRow key={p.id} p={p} />
            ))}
          </ul>
        </Section>
      )}

      {build && !needle && connections.length === 0 && tab !== "requested" ? build : nothing && <Empty tab={tab} searching={!!needle} />}

      {showConnected && shownConnections.length > 0 && (
        <Section title="Connected" count={shownConnections.length}>
          <ul className="card divide-y divide-line">
            {shownConnections.map((p) => (
              <ConnectionRow key={p.id} p={p} />
            ))}
          </ul>
        </Section>
      )}

      {showRequested && shownSent.length > 0 && (
        <Section title="Requested" count={shownSent.length} hint="Private profiles need to accept before you're connected.">
          <ul className="card divide-y divide-line overflow-hidden">
            {shownSent.map((p) => (
              <SentRow key={p.id} p={p} />
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

function Section({ title, count, hint, children }: { title: string; count: number; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline gap-x-2 px-1">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <span className="text-sm font-medium text-muted tabular-nums">{count}</span>
        {hint && <p className="w-full text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** A thin upright line between who someone is and what you can do. */
function Divider() {
  return <span aria-hidden className="h-10 w-px shrink-0 self-center bg-line" />;
}

/**
 * Someone you're connected with, one per row: who they are and what they make on the left,
 * then a divider, then Message and the ⋯ menu.
 */
function ConnectionRow({ p }: { p: NetworkPerson }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3.5 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-surface sm:gap-4">
      <Link href={`/creators/${p.handle}`} className="relative shrink-0" aria-label={`${p.name}'s profile`}>
        <Avatar path={p.photo} name={p.name} size={52} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <Link href={`/creators/${p.handle}`} className="truncate font-semibold hover:underline">
            {p.name}
          </Link>
          <span className="hidden shrink-0 text-xs text-muted md:inline">{p.since}</span>
        </div>
        <p className="truncate text-sm text-muted">{p.meta || "Creator"}</p>
        {p.niches.length > 0 && (
          <div className="mt-1.5 hidden flex-wrap gap-1.5 sm:flex">
            {p.niches.slice(0, 3).map((n) => (
              <span key={n} className="chip py-0.5">
                {n}
              </span>
            ))}
          </div>
        )}
      </div>
      <Divider />
      <div className="flex shrink-0 items-center gap-1">
        <Link href={`/messages/${p.handle}`} className="btn-secondary btn-sm" aria-label={`Message ${p.name}`}>
          <MessageCircle size={15} /> <span className="hidden sm:inline">Message</span>
        </Link>
        <RowMenu p={p} />
      </div>
    </li>
  );
}

function RowMenu({ p }: { p: NetworkPerson }) {
  return (
    <Dropdown
      className="relative shrink-0"
      summaryClassName="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-full text-muted transition hover:bg-sunken hover:text-ink [&::-webkit-details-marker]:hidden"
      summary={
        <>
          <MoreHorizontal size={18} />
          <span className="sr-only">More for {p.name}</span>
        </>
      }
    >
      <div className="card absolute right-0 z-30 mt-1 w-48 p-1.5 shadow-lg">
        <Link href={`/creators/${p.handle}`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-sunken">
          <UserRound size={15} /> View profile
        </Link>
        <ConfirmForm action={removeConnection} message={`Remove ${p.name} from your network? You won't be able to message each other until you connect again.`}>
          <input type="hidden" name="id" value={p.id} />
          <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft">
            <UserMinus size={15} /> Remove connection
          </button>
        </ConfirmForm>
      </div>
    </Dropdown>
  );
}

/** Someone asking to connect: their note, and Accept / Decline right there. */
function IncomingRow({ p }: { p: NetworkPerson }) {
  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 gap-3">
        <Link href={`/creators/${p.handle}`} className="shrink-0">
          <Avatar path={p.photo} name={p.name} size={48} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/creators/${p.handle}`} className="font-semibold hover:underline">
            {p.name}
          </Link>
          <p className="truncate text-sm text-muted">
            {p.meta || "Creator"} · {p.since}
          </p>
          {p.note && <p className="mt-2 rounded-2xl rounded-tl-sm bg-sunken px-3.5 py-2 text-sm">{p.note}</p>}
        </div>
      </div>
      <span aria-hidden className="hidden h-10 w-px shrink-0 bg-line sm:block" />
      <div className="flex shrink-0 gap-2 sm:self-center">
        <form action={acceptConnection}>
          <input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="chat" value={p.handle} />
          <button className="btn-primary btn-sm">
            <Check size={15} /> Accept
          </button>
        </form>
        <form action={declineConnection}>
          <input type="hidden" name="id" value={p.id} />
          <button className="btn-secondary btn-sm">Decline</button>
        </form>
      </div>
    </li>
  );
}

/** A request you sent that they haven't answered yet. */
function SentRow({ p }: { p: NetworkPerson }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3.5 sm:gap-4">
      <Link href={`/creators/${p.handle}`} className="relative shrink-0" aria-label={`${p.name}'s profile`}>
        <Avatar path={p.photo} name={p.name} size={52} />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/creators/${p.handle}`} className="block truncate font-semibold hover:underline">
          {p.name}
        </Link>
        <p className="truncate text-sm text-muted">{p.meta || "Creator"}</p>
        <p className="mt-0.5 truncate text-xs text-muted">{p.since}</p>
      </div>
      <Divider />
      <ConfirmForm action={removeConnection} message={`Withdraw your request to ${p.name}?`}>
        <input type="hidden" name="id" value={p.id} />
        <button className="btn-secondary btn-sm">Withdraw</button>
      </ConfirmForm>
    </li>
  );
}

function Empty({ tab, searching }: { tab: NetworkTab; searching: boolean }) {
  const [title, body] = searching
    ? ["Nobody matches that", "Try a different name, city, skill or niche."]
    : tab === "requested"
      ? ["No pending requests", "When you ask someone to connect, they show here until they accept."]
      : tab === "connected"
        ? ["No connections yet", "Once someone accepts your request, they show up here."]
        : ["Your network is empty", "Connect with creators near you or in your niche to collab and chat."];
  return (
    <div className="empty">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sunken text-muted">
        <Users size={22} />
      </span>
      <p className="font-semibold text-ink">{title}</p>
      <p className="max-w-sm text-sm">{body}</p>
      {!searching && (
        <Link href="/creators" className="btn-primary btn-sm mt-2">
          Find creators
        </Link>
      )}
    </div>
  );
}
