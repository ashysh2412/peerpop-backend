import type { Metadata } from "next";
import { Plus, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyIcon } from "@/components/empty-icon";
import { type GroupCardData, GroupsBrowser } from "@/components/groups-browser";
import { updatedLabel } from "@/components/youtube-stats";
import { GroupsSkeleton } from "@/components/skeleton";
import { getGroupPreviews, getGroups } from "@/lib/groups/data";
import { requireUser } from "@/lib/profile/data";

export const metadata: Metadata = { title: "Groups · Peerpop" };

function currentTime() {
  return Date.now();
}

export default function GroupsPage() {
  return (
    <main className="page">
      <Suspense fallback={<GroupsSkeleton />}>
        <Groups />
      </Suspense>
    </main>
  );
}

async function Groups() {
  const { supabase } = await requireUser("/groups");
  const groups = await getGroups(supabase);
  const previews = await getGroupPreviews(supabase, groups.map((g) => g.id));
  const now = currentTime();
  // Your groups first, then the busiest.
  const cards: GroupCardData[] = groups
    .map((g) => {
      const p = previews.get(g.id);
      return { ...g, faces: p?.faces ?? [], active: p?.last_post_at ? updatedLabel(p.last_post_at, now) : null };
    })
    .sort((a, b) => Number(b.my_status === "member") - Number(a.my_status === "member") || b.member_count - a.member_count);

  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="mr-auto">
          <h1 className="page-title">Groups</h1>
          <p className="mt-1 text-muted">Meet creators who make what you make, or live where you live.</p>
        </div>
        <Link href="/groups/new" className="btn-primary">
          <Plus size={18} /> Start a group
        </Link>
      </div>

      {groups.length === 0 ? (
        <div className="empty">
          <EmptyIcon icon={Users} />
          <p className="font-semibold text-ink">No groups yet</p>
          <p className="text-sm">Start the first one, like &quot;Pune food creators&quot; or &quot;Reel editors&quot;.</p>
          <Link href="/groups/new" className="btn-primary btn-sm mt-1">
            Start a group
          </Link>
        </div>
      ) : (
        <GroupsBrowser groups={cards} />
      )}
    </div>
  );
}
