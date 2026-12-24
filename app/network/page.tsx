import type { Metadata } from "next";
import { Suspense } from "react";
import { loadShell } from "@/components/app-shell";
import { BuildYourNetwork, PeopleRail } from "@/components/people-you-should-know";
import { SeenPeople } from "@/components/seen-people";
import { getPeopleToKnow } from "@/lib/people/data";
import { parseSeen, seenCookie } from "@/lib/people/seen";
import { cookies } from "next/headers";
import { StickyRail } from "@/components/sticky-rail";
import { type NetworkPerson, NetworkList } from "@/components/network-list";
import { parseNetworkTab } from "@/lib/network/href";
import { updatedLabel } from "@/components/youtube-stats";
import { NetworkSkeleton } from "@/components/skeleton";
import { CITIES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { getNetwork } from "@/lib/connections/data";
import { requireUser } from "@/lib/profile/data";

export const metadata: Metadata = { title: "My network · Peerpop" };

export default function NetworkPage({ searchParams }: PageProps<"/network">) {
  return (
    <main className="page">
      <Suspense fallback={<NetworkSkeleton />}>
        <Network searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function currentTime() {
  return Date.now();
}

async function Network({ searchParams }: Pick<PageProps<"/network">, "searchParams">) {
  const { supabase, user } = await requireUser("/network");
  const shell = await loadShell(supabase, user);
  const now = currentTime();
  const [{ tab: rawTab }, network, jar] = await Promise.all([searchParams, getNetwork(supabase, user.id), cookies()]);
  const p = shell.profile;
  // Same people and true reasons as Home (no one I'm connected to, waiting on, blocked, or me).
  // With no connections yet they fill the page ("Build your network"); otherwise they sit on the right.
  const none = network.connections.length === 0;
  const people = await getPeopleToKnow(
    supabase,
    user.id,
    { city_slug: p.city_slug, niches: p.niches, skills: p.skills, languages: p.languages ?? [] },
    network.connections.length,
    now,
    { seen: parseSeen(jar.get(seenCookie("home"))?.value), limit: none ? 8 : 4 },
  );
  const tab = parseNetworkTab(rawTab);

  type Row = (typeof network.connections)[number];
  const person = (r: Row, since: string): NetworkPerson => {
    const p = r.profile;
    return {
      id: r.id,
      handle: p.handle,
      name: p.display_name,
      photo: p.photo_path,
      meta: [p.city_slug ? labelFor(CITIES, p.city_slug) : null, p.skills?.[0] ? labelFor(SKILLS, p.skills[0]) : null].filter(Boolean).join(" · "),
      niches: (p.niches ?? []).map((n) => labelFor(NICHES, n)),
      since,
      note: r.message,
    };
  };
  const month = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  const connections = network.connections.map((r) => person(r, `Since ${month(r.responded_at ?? r.created_at)}`));
  const requests = network.received.map((r) => person(r, `asked ${updatedLabel(r.created_at, now)}`));
  const sent = network.sent.map((r) => person(r, `Requested ${updatedLabel(r.created_at, now)}`));

  return (
    // No profile card or quick links here: the list gets the room, and suggestions sit on the right.
    <div className="mx-auto grid w-full max-w-[1240px] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
      <SeenPeople where="network" ids={people.map((x) => x.user_id)} />
      <NetworkList tab={tab} connections={connections} requests={requests} sent={sent} build={none ? <BuildYourNetwork people={people} /> : undefined} />
      {!none && people.length > 0 && (
        <StickyRail>
          <aside className="flex min-w-0 flex-col gap-4">
            <PeopleRail people={people} />
          </aside>
        </StickyRail>
      )}
    </div>
  );
}
