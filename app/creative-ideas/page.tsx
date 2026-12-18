import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getTeasers } from "@/lib/creative-ideas/data";
import { requireUser } from "@/lib/profile/data";

/** /creative-ideas opens the newest edition. */
export default function CreativeIdeasIndex() {
  return (
    <Suspense>
      <Latest />
    </Suspense>
  );
}

async function Latest() {
  const { supabase } = await requireUser("/creative-ideas");
  const [latest] = await getTeasers(supabase);
  if (!latest) notFound();
  redirect(`/creative-ideas/${latest.edition}`);
  return null;
}
