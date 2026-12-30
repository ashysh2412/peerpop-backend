"use client";

import { CheckCircle2, Send } from "lucide-react";
import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/ui";
import { defaultText, parseHandles, personalise, type BroadcastAudience } from "@/lib/admin/broadcast";
import type { FormState } from "@/lib/profile/types";
import { sendBroadcast } from "./actions";

export function BroadcastForm({ counts, sampleName }: { counts: Record<Exclude<BroadcastAudience, "picked">, number>; sampleName: string }) {
  const [audience, setAudience] = useState<BroadcastAudience>(counts.new > 0 ? "new" : "incomplete");
  const [text, setText] = useState(() => defaultText(counts.new > 0 ? "new" : "incomplete"));
  const [confirming, setConfirming] = useState(false);
  const [handles, setHandles] = useState("");
  const [state, action] = useActionState<FormState, FormData>(async (prev, data) => {
    const result = await sendBroadcast(prev, data);
    setConfirming(false);
    return result;
  }, {});
  const count = audience === "picked" ? parseHandles(handles).length : counts[audience];

  if (state.ok) {
    return (
      <div className="card flex flex-col gap-2 p-5">
        <p className="flex items-center gap-2 text-lg font-semibold"><CheckCircle2 size={20} className="text-success" /> {state.message}</p>
        <p className="text-sm text-muted">Replies show up in the Peerpop account&apos;s Messages.</p>
      </div>
    );
  }

  return (
    <form action={action} className="card flex flex-col gap-5 p-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">Who gets it</legend>
        {(
          [
            ["new", "New members who haven't heard from Peerpop yet"],
            ["basics", "Everyone missing their city or niche"],
            ["incomplete", "Everyone missing something in their profile"],
            ["everyone", "Every creator"],
            ["picked", "Only creators I pick"],
          ] as const
        ).map(([value, label]) => (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-line p-3 has-[:checked]:border-brand has-[:checked]:bg-brand-soft"
          >
            <input
              type="radio"
              name="audience"
              value={value}
              checked={audience === value}
              onChange={() => {
                // Swap in that audience's starting message, unless the admin already edited it.
                if (text === defaultText(audience)) setText(defaultText(value));
                setAudience(value);
                setConfirming(false);
              }}
              className="h-4 w-4 accent-[var(--brand)]"
            />
            <span className="flex-1 text-sm font-medium">{label}</span>
            {value !== "picked" && <span className="chip">{counts[value]}</span>}
          </label>
        ))}
      </fieldset>

      {audience === "picked" && (
        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold">Their Peerpop handles</span>
          <textarea
            name="handles"
            value={handles}
            onChange={(e) => {
              setHandles(e.target.value);
              setConfirming(false);
            }}
            rows={4}
            placeholder={"noorsabha\nneelamisrani"}
            className="input resize-y py-2.5 leading-relaxed"
          />
          <span className="text-xs text-muted">One per line. Anyone who already got this exact message is skipped.</span>
        </label>
      )}

      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold">Message</span>
        <textarea
          name="body"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setConfirming(false);
          }}
          maxLength={2000}
          rows={14}
          className="input min-h-80 resize-y py-2.5 leading-relaxed"
        />
        <span className="text-xs text-muted">{"{name}"} becomes each creator&apos;s first name.</span>
      </label>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">How {sampleName} will see it</p>
        <p className="rounded-2xl rounded-bl-md bg-sunken px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap">{personalise(text, sampleName)}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {confirming ? (
          <>
            <SubmitButton pendingText="Sending…">
              <Send size={16} /> Yes, send to {count}{audience === "picked" ? " picked" : ""} now
            </SubmitButton>
            <button type="button" onClick={() => setConfirming(false)} className="btn-secondary">
              Cancel
            </button>
          </>
        ) : (
          <button type="button" disabled={!text.trim() || count === 0} onClick={() => setConfirming(true)} className="btn-primary">
            <Send size={16} /> Send to {count} creator{count === 1 ? "" : "s"}
          </button>
        )}
        <FormMessage state={state} />
      </div>
      {confirming && (
        <p className="text-sm text-muted">Each creator gets this as a personal chat from Peerpop, plus an email. This can&apos;t be undone.</p>
      )}
    </form>
  );
}
