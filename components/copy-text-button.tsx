"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** Copies a bit of text (e.g. a Creative Idea's hashtags) and says so for 2 seconds. */
export function CopyTextButton({ text, label = "Copy", className = "btn-secondary btn-sm" }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt("Copy this", text);
        }
      }}
    >
      {copied ? <Check size={15} className="text-success" /> : <Copy size={15} />} {copied ? "Copied" : label}
    </button>
  );
}
