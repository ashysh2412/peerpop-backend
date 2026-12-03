"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import type { ProfileVideo } from "@/lib/profile/types";
import { embedUrl } from "@/lib/videos/parse";
import { YouTubeIcon } from "./brand-icons";

const NAMES = { youtube: "YouTube video", instagram: "Instagram Reel", drive: "Video", vimeo: "Vimeo video" } as const;
// Drive and Vimeo have no thumbnail we can load, so they get a coloured tile instead.
const TILES = {
  instagram: "bg-gradient-to-br from-fuchsia-500 via-pink-500 to-amber-400",
  drive: "bg-gradient-to-br from-sky-500 via-emerald-500 to-amber-400",
  vimeo: "bg-gradient-to-br from-sky-400 to-blue-600",
  youtube: "bg-sunken",
} as const;

/**
 * Shows the thumbnail first and loads the player only when tapped, to keep pages light on mobile data.
 * Plays inline in the same frame. `compact` only changes Instagram, which can't play here: a small
 * row that opens the Reel on Instagram.
 */
export function VideoEmbed({ video, compact = false }: { video: ProfileVideo; compact?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  // Next.js keeps pages you leave alive in the background (hidden, not removed), so a started
  // video would keep playing on the next page, e.g. on Creators. When this video is hidden,
  // stop the player and go back to the thumbnail; it only plays again when tapped.
  useLayoutEffect(() => {
    if (!playing) return;
    const el = frame.current;
    return () => {
      if (el) el.src = "about:blank";
      setPlaying(false);
    };
  }, [playing]);
  const label = video.title ?? NAMES[video.platform];
  const player = embedUrl(video.platform, video.external_id);

  if (compact && video.platform === "instagram") {
    const external = true;
    const inner = (
      <>
        <span className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-xl bg-sunken sm:w-44">
          {video.thumbnail_url ? (
            <Image src={video.thumbnail_url} alt="" fill sizes="176px" className="object-cover" />
          ) : (
            <span className={`absolute inset-0 ${TILES[video.platform]}`} />
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-black/15">
            <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm text-white ${external ? "bg-black/50" : "bg-red-600"}`}>▶</span>
          </span>
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="line-clamp-2 text-sm font-semibold">{label}</span>
          <span className="mt-0.5 block text-xs text-muted">{external ? "Opens on Instagram" : "Tap to play"}</span>
        </span>
      </>
    );
    const cls = "flex w-full items-center gap-3 rounded-2xl border border-line p-2 transition hover:bg-sunken";
    return external ? (
      <a href={video.url} target="_blank" rel="noreferrer" className={cls}>
        {inner}
      </a>
    ) : (
      <button type="button" onClick={() => setPlaying(true)} className={cls} aria-label={`Play ${label}`}>
        {inner}
      </button>
    );
  }

  if (video.platform === "instagram") {
    return (
      <a
        href={video.url}
        target="_blank"
        rel="noreferrer"
        className="flex aspect-video flex-col items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-fuchsia-500 via-pink-500 to-amber-400 p-4 text-center text-white"
      >
        <span className="text-sm font-medium">Watch on Instagram</span>
        {video.title && <span className="line-clamp-2 text-sm opacity-90">{video.title}</span>}
      </a>
    );
  }

  if (playing) {
    return (
      <iframe
        ref={frame}
        className="aspect-video w-full rounded-2xl bg-black"
        src={player ?? undefined}
        title={label}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }

  // The same 16:9 frame before and after playing, so the post doesn't jump when the video starts.
  const source = { youtube: "YouTube", drive: "Google Drive", vimeo: "Vimeo", instagram: "Instagram" }[video.platform];
  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-black text-left"
      aria-label={`Play ${label}`}
    >
      {video.thumbnail_url ? (
        <Image
          src={video.thumbnail_url}
          alt=""
          fill
          sizes="(min-width: 1024px) 560px, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <span className={`absolute inset-0 ${TILES[video.platform]}`} />
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/10" />
      <span className="absolute inset-0 flex items-center justify-center">
        {/* Frosted dark glass, so it reads on any thumbnail (light or busy) without a white blob on top. */}
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/40 text-white shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/40 backdrop-blur-md transition duration-200 group-hover:scale-110 group-hover:bg-white group-hover:text-ink group-hover:ring-white">
          <Play size={22} strokeWidth={0} className="ml-0.5 fill-current" />
        </span>
      </span>
      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 sm:p-4">
        <span className="min-w-0 text-white">
          {video.title && <span className="line-clamp-1 text-sm font-semibold drop-shadow">{video.title}</span>}
          <span className="flex items-center gap-1.5 text-xs font-medium text-white/90">
            {video.platform === "youtube" && <YouTubeIcon size={14} color />} {source}
          </span>
        </span>
      </span>
    </button>
  );
}
