"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";

/** Opens the phone's share sheet for a link; on laptops it copies the link instead. */
export function ShareLinkButton({ path, title, className = "btn-ghost btn-sm" }: { path: string; title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const url = new URL(path, window.location.origin).toString();
        if (navigator.share) {
          try {
            await navigator.share({ title, url });
          } catch {}
          return;
        }
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {}
      }}
    >
      {copied ? <Check size={16} className="text-success" /> : <Share2 size={16} />} {copied ? "Link copied" : "Share"}
    </button>
  );
}
