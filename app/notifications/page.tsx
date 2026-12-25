import type { Metadata } from "next";
import {
  Bell,
  BriefcaseBusiness,
  Check,
  Eye,
  Heart,
  LayoutGrid,
  Megaphone,
  MessageCircle,
  Sparkles,
  Star,
  UserPlus,
} from "lucide-react";
import { EmptyIcon } from "@/components/empty-icon";
import { CollabIcon } from "@/components/brand-icons";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { updatedLabel } from "@/components/youtube-stats";
import { requireUser } from "@/lib/profile/data";
import { AppShell, loadShell } from "@/components/app-shell";
import { CollabsRail, RequestsRail } from "@/components/rail";
import { listCollabs } from "@/lib/collabs/data";
import { getOpenBrandCollabs } from "@/lib/brand-collabs/data";
import { getWaitingRequests } from "@/lib/connections/data";
import { MarkRead } from "./mark-read";
import { ListPageSkeleton } from "@/components/skeleton";

export const metadata: Metadata = { title: "Notifications · Peerpop" };

type Notification = {
  id: string;
  kind:
    | "connection_request"
    | "connection_accepted"
    | "collab_interest"
    | "collab_accepted"
    | "post_like"
    | "post_comment"
    | "collab_new"
    | "group_request"
    | "group_accepted"
    | "new_member"
    | "spotlight_award"
    | "spotlight_live"
    | "profile_view"
    | "brand_deal";
  actor_id: string | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
};

type Actor = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
};

const KIND_ICON: Record<
  Notification["kind"],
  {
    icon: React.ComponentType<{
      size?: number;
      strokeWidth?: number;
      className?: string;
    }>;
    tone: string;
  }
> = {
  connection_request: { icon: UserPlus, tone: "bg-brand" },
  connection_accepted: { icon: Check, tone: "bg-success" },
  collab_interest: { icon: CollabIcon, tone: "bg-brand-ink" },
  collab_accepted: { icon: Check, tone: "bg-success" },
  post_like: { icon: Heart, tone: "bg-notify" },
  post_comment: { icon: MessageCircle, tone: "bg-info" },
  collab_new: { icon: Megaphone, tone: "bg-brand" },
  group_request: { icon: LayoutGrid, tone: "bg-brand" },
  group_accepted: { icon: Check, tone: "bg-success" },
  new_member: { icon: Sparkles, tone: "bg-new" },
  spotlight_award: { icon: Star, tone: "bg-ink" },
  spotlight_live: { icon: Star, tone: "bg-ink" },
  profile_view: { icon: Eye, tone: "bg-ink" },
  brand_deal: { icon: BriefcaseBusiness, tone: "bg-ink" },
};

const TEXT: Record<Notification["kind"], string> = {
  connection_request: "wants to connect with you",
  connection_accepted: "accepted your connection request",
  collab_interest: "is interested in your project",
  collab_accepted: "accepted you for their project",
  post_like: "liked your post",
  post_comment: "commented on your post",
  collab_new: "posted a project that fits you",
  group_request: "asked to join your group",
  group_accepted: "let you into their group",
  new_member: "is new here, near you or in your niche. Say hi!",
  // Spotlight bells come from the Peerpop account and read as whole sentences (no name in front).
  spotlight_award: "Congratulations! You've been featured in the Peerpop Spotlight. Your recognition badge is now live on your profile.",
  spotlight_live: "This week's Peerpop Spotlight is live! Discover and connect with our featured creators.",
  profile_view: "New people viewed your profile. Tap to see who.",
  // Brand deal bells have no person on them: the brand's name goes in front (SQL 44).
  brand_deal: "posted a brand deal that fits you. Tap to see it.",
};

/** Bells from the Peerpop account that read as whole sentences, with no name in front. */
const SENTENCE = (kind: Notification["kind"]) => kind.startsWith("spotlight_") || kind === "profile_view";

function currentTime() {
  return Date.now();
}

export default function NotificationsPage() {
  return (
    <main className="page">
      <Suspense fallback={<ListPageSkeleton tabs={false} />}>
        <Notifications />
      </Suspense>
    </main>
  );
}

async function Notifications() {
  const { supabase, user } = await requireUser("/notifications");
  const nowIso = new Date(currentTime()).toISOString();
  const [shell, waiting, { collabs }] = await Promise.all([
    loadShell(supabase, user),
    getWaitingRequests(supabase, user.id),
    listCollabs(supabase, { city: null, niche: null, role: null }, 0, nowIso),
  ]);
  const right = (
    <>
      <RequestsRail {...waiting} />
      <CollabsRail collabs={collabs.slice(0, 4)} />
    </>
  );
  // Requests still waiting on you; older request notifications whose request was accepted read as "connected".
  const { data: toMe } = await supabase.from("connections").select("from_user, status").eq("to_user", user.id);
  const requestStatus = new Map((toMe ?? []).map((r) => [r.from_user as string, r.status as string]));
  const { data } = await supabase
    .from("notifications")
    .select("id, kind, actor_id, entity_id, read_at, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);
  const items = (data ?? []) as Notification[];
  // Brand deal bells: the brand's name and logo come from the open deal. A deal that has closed shows as "A brand".
  const brandDeals = items.some((n) => n.kind === "brand_deal") ? await getOpenBrandCollabs(supabase) : [];
  const dealFor = new Map(brandDeals.map((d) => [d.id, d]));
  const actorIds = [
    ...new Set(items.map((n) => n.actor_id).filter((id): id is string => !!id)),
  ];
  const { data: actors } = actorIds.length
    ? await supabase
        .from("creator_profiles")
        .select("user_id, handle, display_name, photo_path")
        .in("user_id", actorIds)
    : { data: [] };
  // Collab notifications point at the interest; look up its post so the link opens the collab.
  const interestIds = items
    .filter(
      (n) =>
        n.kind.startsWith("collab_") && n.kind !== "collab_new" && n.entity_id,
    )
    .map((n) => n.entity_id!);
  const { data: interests } = interestIds.length
    ? await supabase
        .from("collab_interests")
        .select("id, post_id")
        .in("id", interestIds)
    : { data: [] };
  const groupIds = items
    .filter((n) => n.kind.startsWith("group_") && n.entity_id)
    .map((n) => n.entity_id!);
  const { data: groups } = groupIds.length
    ? await supabase.from("groups").select("id, slug").in("id", groupIds)
    : { data: [] };
  // Weekly Spotlight editions have their own bell wording and open the Spotlight page.
  const spotlightPostIds = items.filter((n) => n.kind.startsWith("spotlight_") && n.entity_id).map((n) => n.entity_id!);
  const editionFor = new Map<string, { edition: number | null; kind: string; bell_featured: string | null; bell_everyone: string | null }>();
  if (spotlightPostIds.length) {
    const { data: sp } = await supabase.from("posts").select("id, spotlight_event_id").in("id", spotlightPostIds);
    const eventIds = [...new Set((sp ?? []).map((p) => p.spotlight_event_id as string | null).filter((id): id is string => !!id))];
    const { data: ev, error: evErr } = eventIds.length
      ? await supabase.from("spotlight_events").select("id, kind, edition, bell_featured, bell_everyone").in("id", eventIds)
      : { data: [], error: null };
    if (!evErr) {
      const byEvent = new Map((ev ?? []).map((e) => [e.id as string, e]));
      for (const p of sp ?? []) {
        const e = byEvent.get(p.spotlight_event_id as string);
        if (e) editionFor.set(p.id as string, e as never);
      }
    }
  }
  const groupSlug = new Map(
    (groups ?? []).map((g) => [g.id as string, g.slug as string]),
  );
  const postFor = new Map(
    (interests ?? []).map((i) => [i.id as string, i.post_id as string]),
  );
  const byId = new Map(((actors ?? []) as Actor[]).map((a) => [a.user_id, a]));
  // A request that was withdrawn and sent again shows once, as the latest.
  const seen = new Set<string>();
  const shown = items.filter((n) => {
    const key = `${n.kind}:${n.actor_id}:${n.kind.startsWith("post_") || n.kind.startsWith("group_") || n.kind.startsWith("spotlight_") || n.kind === "collab_new" ? n.entity_id : ""}`;
    if (n.kind === "brand_deal") return !!n.entity_id;
    if (!n.actor_id || !byId.has(n.actor_id) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const unread = items.filter((n) => !n.read_at).length;
  const now = currentTime();

  if (shown.length === 0) {
    return (
      <AppShell shell={shell} right={right}>
        <h1 className="page-title">Notifications</h1>
        <div className="empty">
          <EmptyIcon icon={Bell} />
          <p className="font-semibold text-ink">You&apos;re all caught up</p>
          <p className="text-sm">
            Requests, likes, comments, collab replies and new creators near you
            will show up here.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell shell={shell} right={right}>
      <h1 className="page-title">Notifications</h1>
      <ul className="card divide-y divide-line overflow-hidden">
        <MarkRead unread={unread} />
        {shown.map((n) => {
          const deal = n.kind === "brand_deal" && n.entity_id ? dealFor.get(n.entity_id) : undefined;
          const actor: Actor =
            n.kind === "brand_deal"
              ? { user_id: "", handle: "", display_name: deal?.org_name ?? "A brand", photo_path: deal?.org_logo ?? null }
              : byId.get(n.actor_id!)!;
          const { icon: Icon, tone } = KIND_ICON[n.kind];
          const href =
            n.kind === "profile_view"
              ? "/profile-views"
              : n.kind === "brand_deal"
              ? `/brands#deal-${n.entity_id}`
              : n.kind === "connection_request" && requestStatus.get(actor.user_id) === "pending"
              ? "/network"
              : n.kind.startsWith("spotlight_") && n.entity_id && editionFor.get(n.entity_id)?.kind === "edition" && editionFor.get(n.entity_id)?.edition
                ? `/spotlight/edition/${editionFor.get(n.entity_id)!.edition}`
              : (n.kind.startsWith("post_") || n.kind.startsWith("spotlight_")) && n.entity_id
                ? `/posts/${n.entity_id}`
                : n.kind.startsWith("group_") &&
                    n.entity_id &&
                    groupSlug.has(n.entity_id)
                  ? `/groups/${groupSlug.get(n.entity_id)}${n.kind === "group_request" ? "?tab=requests" : ""}`
                  : n.kind === "collab_new" && n.entity_id
                    ? `/collabs/${n.entity_id}`
                    : n.entity_id && postFor.has(n.entity_id)
                      ? `/collabs/${postFor.get(n.entity_id)}`
                      : `/creators/${actor.handle}`;
          return (
            <li key={n.id}>
              <Link
                href={href}
                className={`flex items-center gap-3 p-4 transition hover:bg-card-hover ${n.read_at ? "" : "bg-brand-soft/60"}`}
              >
                <div className="relative shrink-0">
                  <Avatar
                    path={actor.photo_path}
                    name={actor.display_name}
                    size={44}
                  />
                  <span
                    className={`absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full text-white ring-2 ring-card ${tone}`}
                  >
                    <Icon size={11} strokeWidth={2.5} />
                  </span>
                </div>
                <p className="flex-1 text-sm leading-snug">
                  {!SENTENCE(n.kind) && (
                    <>
                      <b>{actor.display_name}</b>{" "}
                    </>
                  )}
                  {n.kind === "connection_request" && requestStatus.get(actor.user_id) === "accepted"
                    ? "and you are now connected"
                    : (n.kind === "spotlight_award" && n.entity_id && editionFor.get(n.entity_id)?.bell_featured) ||
                      (n.kind === "spotlight_live" && n.entity_id && editionFor.get(n.entity_id)?.bell_everyone) ||
                      TEXT[n.kind]}
                  {n.kind === "connection_request" && requestStatus.get(actor.user_id) === "pending" && (
                    <span className="ml-1.5 font-semibold text-brand-ink">
                      Review
                    </span>
                  )}
                </p>
                <span className="shrink-0 text-xs text-muted">
                  {updatedLabel(n.created_at, now)}
                </span>
                {!n.read_at && (
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-brand"
                    aria-label="New"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </AppShell>
  );
}
