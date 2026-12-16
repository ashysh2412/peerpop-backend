"use client";

import { BriefcaseBusiness, Check, Sparkles } from "lucide-react";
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

  // Two big cards, so brands and agencies notice their side at once (owner, 16 Dec: the old switch looked too plain).
  const tab = (k: Kind, label: string, sub: string, Icon: typeof Sparkles) => {
    const on = kind === k;
    return (
      <button
        type="button"
        role="tab"
        aria-selected={on}
        onClick={() => pick(k)}
        className={`relative flex flex-1 flex-col items-center gap-1.5 rounded-2xl border-2 px-2 py-3.5 text-center transition sm:px-3 ${
          on ? "border-ink bg-ink text-white shadow-[0_6px_16px_rgba(16,15,25,0.18)]" : "border-line bg-card text-ink hover:border-brand hover:bg-brand-soft"
        }`}
      >
        {on && (
          <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-ink" aria-hidden>
            <Check size={12} strokeWidth={3.5} />
          </span>
        )}
        <span className={`flex h-10 w-10 items-center justify-center rounded-full ${on ? "bg-brand text-ink" : "bg-brand-soft text-ink"}`} aria-hidden>
          <Icon size={20} />
        </span>
        <span className="text-[15px] leading-tight font-semibold">{label}</span>
        <span className={`text-xs leading-snug ${on ? "text-white/75" : "text-muted"}`}>{sub}</span>
      </button>
    );
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="text-center text-sm font-semibold text-ink">Who are you?</p>
        <div role="tablist" aria-label="Account type" className="flex gap-3">
          {tab("creator", "I'm a Creator", "Find collab partners", Sparkles)}
          {tab("brand", "I'm a Brand / Agency", "Find creators for campaigns", BriefcaseBusiness)}
        </div>
      </div>
      {kind === "creator" ? <LoginForm next={next} /> : <BrandLoginForm />}
    </>
  );
}
