import { Plus } from "lucide-react";
import Link from "next/link";
import type { PlatformAccount } from "@/lib/profile/types";
import { InstagramIcon, YouTubeIcon } from "./brand-icons";

const STYLE = {
  instagram: { name: "Instagram", Icon: InstagramIcon, className: "bg-gradient-to-br from-amber-400 via-pink-500 to-violet-600 text-white" },
  youtube: { name: "YouTube", Icon: (p: { size: number }) => <YouTubeIcon color size={p.size + 2} />, className: "border border-line bg-white text-[#0F0F0F]" },
} as const;

/**
 * Instagram and YouTube buttons that open the creator's channels. With `addHref`, a channel
 * that isn't added yet shows as an "Add" button in the same colours. `stack` puts them one below the other.
 */
export function SocialLinks({
  platforms,
  addHref,
  size = "md",
  stack = false,
  className = "",
}: {
  platforms: PlatformAccount[];
  addHref?: string;
  size?: "sm" | "md";
  stack?: boolean;
  className?: string;
}) {
  const links = (["instagram", "youtube"] as const).flatMap((kind) => {
    const url = platforms.find((a) => a.platform === kind && a.url)?.url;
    if (url) return [{ kind, href: url, added: true }];
    return addHref ? [{ kind, href: addHref, added: false }] : [];
  });
  if (links.length === 0) return null;
  const pad = size === "sm" ? "px-3 py-1.5 text-xs" : "px-3.5 py-2 text-sm";
  const layout = stack ? "flex-col" : "flex-wrap justify-center sm:justify-start";
  return (
    <div className={`flex gap-2 ${layout} ${className}`}>
      {links.map(({ kind, href, added }) => {
        const { name, Icon, className: tint } = STYLE[kind];
        const look = `inline-flex items-center gap-1.5 rounded-full font-semibold shadow-sm transition hover:opacity-90 ${stack ? "justify-center" : ""} ${pad} ${tint}`;
        const icon = <Icon size={size === "sm" ? 14 : 16} />;
        return added ? (
          <a key={kind} href={href} target="_blank" rel="noreferrer" className={look}>
            {icon} {name}
          </a>
        ) : (
          <Link key={kind} href={href} className={`${look} opacity-80`}>
            <Plus size={size === "sm" ? 13 : 15} /> {icon} Add {name}
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Instagram and YouTube as small round icons: compact enough to sit beside a name. A channel that
 * isn't added yet shows as a dashed outline with a plus (only when `addHref` is given).
 */
export function SocialIcons({ platforms, addHref, className = "" }: { platforms: PlatformAccount[]; addHref?: string; className?: string }) {
  const items = (["instagram", "youtube"] as const).flatMap((kind) => {
    const acc = platforms.find((a) => a.platform === kind && a.url);
    if (acc) return [{ kind, href: acc.url!, handle: acc.handle, added: true }];
    return addHref ? [{ kind, href: addHref, handle: null, added: false }] : [];
  });
  if (items.length === 0) return null;
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      {items.map(({ kind, href, handle, added }) => {
        const { name, Icon } = STYLE[kind];
        if (!added) {
          return (
            <Link
              key={kind}
              href={href}
              aria-label={`Add ${name}`}
              title={`Add ${name}`}
              className="relative flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-field text-muted grayscale transition hover:border-ink hover:grayscale-0"
            >
              <Icon size={14} />
              <Plus size={10} strokeWidth={3} className="absolute -right-0.5 -bottom-0.5 rounded-full bg-card" />
            </Link>
          );
        }
        const look =
          kind === "instagram"
            ? "bg-gradient-to-br from-amber-400 via-pink-500 to-violet-600 text-white"
            : "border border-line bg-card";
        return (
          <a
            key={kind}
            href={href}
            target="_blank"
            rel="noreferrer"
            aria-label={handle ? `${name}: ${handle}` : name}
            title={handle ? `${name} · ${handle}` : name}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition hover:opacity-85 ${look}`}
          >
            <Icon size={kind === "youtube" ? 14 : 15} />
          </a>
        );
      })}
    </div>
  );
}
