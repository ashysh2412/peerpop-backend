import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { SpotlightPost } from "@/components/spotlight-post";
import { SpotlightStar } from "@/components/spotlight-star";
import { SpotlightPageSeen } from "@/components/spotlight-track";
import { getPublishedEdition, type Edition, type EditionSummary } from "@/lib/spotlight/editions";
import { editionLabel, spotlightDate } from "@/lib/spotlight/rules";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/supabase/session";

function currentTime() {
  return Date.now();
}

/** One edition shown as the same black-and-yellow Spotlight card as the feed post, with the archive below. */
export function EditionPage({ edition, archive, me, now, preview = false }: { edition: Edition | null; archive: EditionSummary[]; me: string | null; now: number; preview?: boolean }) {
  const older = archive.filter((a) => a.id !== edition?.id);
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-8">
      {edition && !preview && <SpotlightPageSeen eventId={edition.id} />}
      <div className="flex items-center gap-2">
        <SpotlightStar size={26} />
        <h1 className="page-title">Peerpop Spotlight</h1>
        {edition?.edition && <span className="chip bg-ink py-0.5 text-xs text-brand">Edition {editionLabel(edition.edition)}</span>}
      </div>
      {edition ? (
        <div className="card p-4">
          <SpotlightPost block={edition} postId={preview ? null : edition.post_id} me={me} now={now} preview={preview} />
        </div>
      ) : (
        <p className="card p-5 text-muted">This week&apos;s edition is on its way. Check back on Thursday.</p>
      )}
      {older.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Previous editions</h2>
          <ul className="card divide-y divide-line overflow-hidden">
            {older.map((a) => (
              <li key={a.id}>
                <Link href={`/spotlight/edition/${a.edition}`} className="flex items-center gap-3 p-4 hover:bg-card-hover">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      Edition {editionLabel(a.edition)} · {a.category}
                    </p>
                    <p className="text-xs text-muted">{spotlightDate(a.published_at)}</p>
                  </div>
                  <span className="flex -space-x-2">
                    {a.photos.slice(0, 4).map((p, i) => (
                      <span key={i} className="rounded-full ring-2 ring-card">
                        <Avatar path={p.photo_path} name={p.name} size={32} />
                      </span>
                    ))}
                  </span>
                  <ArrowRight size={16} className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** A published Spotlight edition (the latest when `number` is null). */
export async function EditionView({ number }: { number: number | null }) {
  const { edition, archive } = await getPublishedEdition(number);
  if (!edition && number !== null) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);
  return <EditionPage edition={edition} archive={archive} me={user?.id ?? null} now={currentTime()} />;
}
