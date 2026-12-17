"use client";

import { BadgeCheck, Download, Share2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Achievement } from "@/lib/spotlight/data";
import { cardBlob, drawSpotlightCard } from "@/lib/spotlight/card";
import { audienceLine, editionLabel, shortTitle, spotlightDate } from "@/lib/spotlight/rules";
import { SpotlightStar } from "./spotlight-star";
import { trackSpotlight } from "./spotlight-track";
import { useModalDialog } from "./use-modal-dialog";

/**
 * The one Peerpop Spotlight badge under a creator's name (however many times they were featured).
 * Tapping it shows every recognition; on your own profile you can share or save each Story card.
 */
export function SpotlightBadge({ achievements, isMe, name, photoUrl }: { achievements: Achievement[]; isMe: boolean; name: string; photoUrl: string | null }) {
  const popup = useModalDialog();
  if (achievements.length === 0) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => popup.current?.showModal()}
        className="inline-flex items-center gap-1.5 rounded-full bg-ink py-1 pr-3 pl-1.5 text-xs font-bold text-brand shadow-[inset_0_0_0_1px_var(--brand)] transition hover:opacity-90"
      >
        <SpotlightStar size={18} /> Peerpop Spotlight <span className="font-medium text-white/70">— Featured Creator</span>
      </button>
      <dialog
        ref={popup}
        onClick={(e) => e.target === e.currentTarget && popup.current?.close()}
        className="m-auto w-[min(440px,calc(100vw-24px))] rounded-3xl bg-card p-0 text-ink shadow-2xl backdrop:bg-ink/50"
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center gap-3 bg-ink px-5 py-4 text-white">
            <SpotlightStar size={36} />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-brand">Peerpop Spotlight</p>
              <p className="text-xs text-white/70">
                {achievements.length === 1 ? "1 recognition" : `${achievements.length} recognitions`}
              </p>
            </div>
            <button type="button" aria-label="Close" onClick={() => popup.current?.close()} className="rounded-full p-2 text-white/80 hover:bg-white/10">
              <X size={18} />
            </button>
          </div>
          <ul className="flex flex-col gap-3 overflow-y-auto p-4">
            {achievements.map((a) => (
              <AchievementItem key={a.award_id} a={a} isMe={isMe} name={name} photoUrl={photoUrl} />
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}

function AchievementItem({ a, isMe, name, photoUrl }: { a: Achievement; isMe: boolean; name: string; photoUrl: string | null }) {
  // Weekly editions celebrate a craft, so they show no counts.
  const isEdition = a.kind === "edition";
  const audience = isEdition || !a.platform ? null : audienceLine(a.platform, a.follower_count);
  const heading = isEdition ? a.category : shortTitle(a.title);
  return (
    <li className="rounded-2xl border border-line p-4">
      {a.edition && <p className="text-[11px] font-semibold tracking-[0.15em] text-brand-ink">EDITION {editionLabel(a.edition)}</p>}
      <p className="font-bold">{heading}</p>
      <p className="mt-0.5 text-xs text-muted">
        {[heading !== a.category ? a.category : null, spotlightDate(a.awarded_at)].filter(Boolean).join(" · ")}
      </p>
      {audience && (
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
          <b>{audience}</b> at the time
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            {a.count_source === "verified" ? (
              <>
                <BadgeCheck size={12} /> Verified
              </>
            ) : (
              "(checked by Peerpop)"
            )}
          </span>
        </p>
      )}
      {a.description.trim() && <p className="mt-2 text-sm">{a.description}</p>}
      {a.edition ? (
        <Link href={`/spotlight/edition/${a.edition}`} className="mt-2 inline-block text-sm font-semibold hover:underline">
          See Edition {editionLabel(a.edition)} →
        </Link>
      ) : (
        a.post_id && (
          <Link href={`/posts/${a.post_id}`} className="mt-2 inline-block text-sm font-semibold hover:underline">
            See the Spotlight post →
          </Link>
        )
      )}
      {isMe && <CardButtons a={a} name={name} photoUrl={photoUrl} audience={audience} />}
    </li>
  );
}

/** Share (phone share sheet, straight to Instagram Stories) and Save for the Story card. */
function CardButtons({ a, name, photoUrl, audience }: { a: Achievement; name: string; photoUrl: string | null; audience: string | null }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function makeFile() {
    const canvas = document.createElement("canvas");
    await drawSpotlightCard(canvas, {
      name,
      photoUrl,
      title: a.kind === "edition" ? a.category : a.title,
      category: a.kind === "edition" && a.edition ? `Edition ${editionLabel(a.edition)}` : a.category,
      date: spotlightDate(a.awarded_at),
      audience,
      fontFamily: getComputedStyle(document.body).fontFamily || "sans-serif",
    });
    const blob = await cardBlob(canvas);
    return blob ? new File([blob], "peerpop-spotlight.png", { type: "image/png" }) : null;
  }

  function save(file: File) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async function run(kind: "share" | "save") {
    setBusy(true);
    setNote(null);
    try {
      const file = await makeFile();
      if (!file) return setNote("Couldn't make the card. Please try again.");
      trackSpotlight(a.event_id, "card_download");
      if (kind === "share" && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "Peerpop Spotlight" });
        } catch {}
        return;
      }
      save(file);
      if (kind === "share") setNote("Saved. Post it on your Instagram Story and tag @officialpeerpop.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
      <p className="text-xs text-muted">Your Story card (1080 × 1920)</p>
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => run("share")} className="btn-primary btn-sm flex-1">
          <Share2 size={15} /> {busy ? "Making…" : "Share"}
        </button>
        <button type="button" disabled={busy} onClick={() => run("save")} className="btn-secondary btn-sm flex-1">
          <Download size={15} /> Download
        </button>
      </div>
      {note && <p className="text-xs text-muted">{note}</p>}
    </div>
  );
}
