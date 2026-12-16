import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BrandChat } from "@/components/brand-chat";
import { ChatSkeleton } from "@/components/skeleton";
import { CITIES, NICHES, labelFor } from "@/lib/catalog";
import { getBrandThread, getChatCreator } from "@/lib/brand-collabs/data";
import { requireOrg } from "@/lib/brand-collabs/require";

export const metadata: Metadata = { title: "Chat · Peerpop", robots: { index: false } };

/** A brand/agency chatting with a creator who said "I'm in" to one of its brand collabs. */
export default function BrandChatPage({ params }: PageProps<"/brand/chat/[handle]">) {
  return (
    <main className="page-narrow">
      <Suspense fallback={<ChatSkeleton />}>
        <Chat params={params} />
      </Suspense>
    </main>
  );
}

async function Chat({ params }: Pick<PageProps<"/brand/chat/[handle]">, "params">) {
  const { handle } = await params;
  const { supabase, user } = await requireOrg(`/brand/chat/${handle}`);
  // Only creators who said "I'm in" to one of this brand's collabs.
  const creator = await getChatCreator(supabase, decodeURIComponent(handle));
  if (!creator) redirect("/brand");
  await supabase.rpc("mark_brand_messages_read", { p_org: user.id, p_creator: creator.user_id });
  const thread = await getBrandThread(supabase, user.id, creator.user_id);
  const first = creator.display_name.split(" ")[0];
  return (
    <BrandChat
      me={user.id}
      orgId={user.id}
      creatorId={creator.user_id}
      other={{
        name: creator.display_name,
        photo: creator.photo_path,
        href: creator.is_listed ? `/creators/${creator.handle}` : null,
        sub: [creator.niches[0] ? labelFor(NICHES, creator.niches[0]) : null, creator.city_slug ? labelFor(CITIES, creator.city_slug) : null].filter(Boolean).join(" · "),
      }}
      initial={thread}
      back="/brand"
      starters={[`Hi ${first}! Thanks for your interest in our brand collab.`, "Can you share your rates?", "Are you free to shoot this week?"]}
    />
  );
}
