import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BrandChat } from "@/components/brand-chat";
import { ChatSkeleton } from "@/components/skeleton";
import { labelFor } from "@/lib/catalog";
import { getBrandThread, getChatOrg } from "@/lib/brand-collabs/data";
import { INDUSTRIES, orgTypeLabel } from "@/lib/org/catalog";
import { requireUser } from "@/lib/profile/data";

export const metadata: Metadata = { title: "Brand chat · Peerpop" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A creator's chat with a brand/agency whose brand collab they said "I'm in" to. */
export default function CreatorBrandChatPage({ params }: PageProps<"/messages/brand/[org]">) {
  return (
    <main className="page-narrow">
      <Suspense fallback={<ChatSkeleton />}>
        <Chat params={params} />
      </Suspense>
    </main>
  );
}

async function Chat({ params }: Pick<PageProps<"/messages/brand/[org]">, "params">) {
  const { org: orgId } = await params;
  const { supabase, user } = await requireUser(`/messages/brand/${orgId}`);
  if (!UUID.test(orgId)) redirect("/messages");
  // Only brands whose collab this creator said "I'm in" to.
  const org = await getChatOrg(supabase, orgId);
  if (!org) redirect("/home?tab=brands");
  await supabase.rpc("mark_brand_messages_read", { p_org: orgId, p_creator: user.id });
  const thread = await getBrandThread(supabase, orgId, user.id);
  return (
    <BrandChat
      me={user.id}
      orgId={orgId}
      creatorId={user.id}
      other={{ name: org.org_name, photo: null, sub: `${orgTypeLabel(org.org_type)} · ${labelFor(INDUSTRIES, org.industry)}` }}
      initial={thread}
      back="/messages"
      starters={["Hi! I'm interested in your brand collab.", "Happy to share my rates and past work."]}
    />
  );
}
