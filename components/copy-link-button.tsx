"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";

/** Copies this page's address, so a collab can be shared on WhatsApp or Instagram. */
export function CopyLinkButton({ className = "btn-secondary btn-sm" }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt("Copy this link", window.location.href);
        }
      }}
    >
      {copied ? <Check size={15} className="text-success" /> : <Link2 size={15} />} {copied ? "Copied" : "Copy link"}
    </button>
  );
}
