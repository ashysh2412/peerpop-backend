"use client";

import { useState } from "react";
import { BrandLoginForm } from "./brand-login-form";
import { LoginForm } from "./login-form";

type Kind = "creator" | "brand";

/** "I'm a Creator | I'm a Brand / Agency" above the login. Creator is the default and its login is unchanged. */
export function AccountSwitch({ initial, next }: { initial: Kind; next: string }) {
  const [kind, setKind] = useState<Kind>(initial);

  function pick(k: Kind) {
    setKind(k);
    // Keep the address in step, so a refresh or a shared link opens the same side.
    const url = new URL(window.location.href);
    if (k === "brand") url.searchParams.set("as", "brand");
    else url.searchParams.delete("as");
    window.history.replaceState(null, "", url);
  }

  const tab = (k: Kind, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={kind === k}
      onClick={() => pick(k)}
      className={`flex-1 rounded-full px-1 py-2 leading-tight text-[13px] font-semibold transition-colors sm:px-2 sm:text-sm ${
        // The picked side turns Peerpop yellow, the other goes plain (owner, 28 Dec:
        // Creator stayed white and looked unpicked). Brand keeps a thin yellow edge so brands still spot it.
        kind === k
          ? "bg-brand text-ink shadow-[0_1px_3px_rgba(16,15,25,0.25)] ring-2 ring-ink"
          : k === "brand"
            ? "text-ink ring-1 ring-inset ring-brand hover:bg-brand/20"
            : "text-muted hover:text-ink"
      }`}
    >
      {label}
    </button>
  );

  return (
    <>
      <div role="tablist" aria-label="Account type" className="flex gap-1 rounded-full bg-sunken p-1">
        {tab("creator", "I'm a Creator")}
        {tab("brand", "I'm a Brand / Agency")}
      </div>
      {kind === "creator" ? <LoginForm next={next} /> : <BrandLoginForm />}
    </>
  );
}
