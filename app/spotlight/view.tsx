import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SpotlightEdition } from "@/components/spotlight-edition";
import { SpotlightStar } from "@/components/spotlight-star";
import { getStates } from "@/lib/connections/data";
import { getPublishedEdition } from "@/lib/spotlight/editions";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/supabase/session";

/** A published Spotlight edition (the latest when `number` is null), with the archive below it. */
export async function EditionView({ number }: { number: number | null }) {
  const { edition, archive } = await getPublishedEdition(number);
  if (!edition) {
    if (number !== null) notFound();
    return (
      <div className="film-grain flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#0c0c0c] px-5 text-center text-white">
        <p className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.2em] text-brand">
          <SpotlightStar size={18} /> PEERPOP SPOTLIGHT
        </p>
        <p className="text-4xl font-semibold tracking-tight">Every Thursday.</p>
        <p className="max-w-md text-white/65">This week&apos;s edition is on its way. Check back soon.</p>
        {archive.length > 0 && (
          <div className="mt-4 flex flex-col gap-2">
            {archive.map((a) => (
              <Link key={a.id} href={`/spotlight/edition/${a.edition}`} className="text-sm text-white/70 underline-offset-4 hover:text-brand hover:underline">
                Edition {String(a.edition).padStart(3, "0")} · {a.category}
              </Link>
            ))}
          </div>
        )}
        <Link href="/home" className="btn-primary mt-2">
          Back to Peerpop <ArrowRight size={16} />
        </Link>
      </div>
    );
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);
  const me = user?.id ?? null;
  const states = me ? await getStates(supabase, me, edition.creators.map((c) => c.user_id)) : new Map();
  return <SpotlightEdition edition={edition} me={me} states={states} archive={archive} />;
}
