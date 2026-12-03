"use client";

import { useRouter } from "next/navigation";

/**
 * Makes a post in a feed open its own page when you click the post itself (its text or the empty
 * space around it). Anything with its own job keeps it: links, buttons, fields, videos, photo
 * controls, the comment thread, and selecting text to copy.
 */
export function PostClick({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <article
      className={className}
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest("a, button, input, textarea, select, label, form, video, iframe, dialog, summary, [role=button], [data-no-post-click]")) return;
        if (target.closest("article") !== e.currentTarget) return;
        if (window.getSelection()?.toString()) return;
        if (e.metaKey || e.ctrlKey) window.open(href, "_blank");
        else router.push(href);
      }}
    >
      {children}
    </article>
  );
}
