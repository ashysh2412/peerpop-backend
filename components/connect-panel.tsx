"use client";

import { Check, Clock, UserPlus } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { acceptConnection, declineConnection, removeConnection, sendConnectionRequest } from "@/app/network/actions";
import type { ConnectionState } from "@/lib/connections/data";
import type { FormState } from "@/lib/profile/types";
import { FormMessage } from "./ui";

function ConnectButton({ compact, primary = false }: { compact: boolean; primary?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={compact ? `${primary ? "btn-primary" : "btn-secondary"} btn-sm w-full` : "btn-primary"}>
      {/* In lists (compact) Connect is white, so a column of people isn't a column of yellow. */}
      <UserPlus size={compact ? 15 : 17} className="shrink-0" /> {pending ? "Sending…" : "Connect"}
    </button>
  );
}

/** The Connect / Pending / Connected controls on someone's profile. */
export function ConnectPanel({
  otherId,
  name,
  state,
  compact = false,
  primary = false,
  note,
}: {
  otherId: string;
  name: string;
  state: ConnectionState;
  /** Search cards: no note field, and no remove or decline buttons. */
  compact?: boolean;
  /** Compact but still the card's main action (Creators grid): a yellow Connect. */
  primary?: boolean;
  /** A ready-made hello sent with the request (Jodi suggestions). */
  note?: string;
}) {
  const [sendState, send] = useActionState<FormState, FormData>(sendConnectionRequest, {});
  const [writing, setWriting] = useState(false);

  if (state.kind === "connected" && compact) {
    return (
      <span className="inline-flex h-8 items-center gap-1.5 text-sm font-medium text-success">
        <Check size={15} /> Connected
      </span>
    );
  }
  if (state.kind === "sent" && compact) {
    return (
      <span className="inline-flex h-8 items-center gap-1.5 text-sm font-medium text-muted">
        <Clock size={15} /> Request sent
      </span>
    );
  }

  // Connected is a status, not a button. Removing lives in the profile's "…" menu, away from Message.
  if (state.kind === "connected") {
    return (
      <span className="inline-flex h-10 items-center gap-1.5 text-sm font-medium text-success">
        <Check size={16} /> Connected
      </span>
    );
  }

  if (state.kind === "sent") {
    return (
      <form action={removeConnection} className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted">
          <Clock size={16} /> Request sent
        </span>
        <input type="hidden" name="id" value={state.id} />
        <button type="submit" className="btn-ghost btn-sm">
          Withdraw
        </button>
      </form>
    );
  }

  if (state.kind === "received" && compact) {
    return (
      <form action={acceptConnection}>
        <input type="hidden" name="id" value={state.id} />
        <button type="submit" className="btn-primary btn-sm w-full">
          <Check size={15} /> Accept request
        </button>
      </form>
    );
  }

  if (state.kind === "received") {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm">
          <b>{name}</b> wants to connect
          {state.message && <span className="text-muted">: &ldquo;{state.message}&rdquo;</span>}
        </p>
        <div className="flex gap-2">
          <form action={acceptConnection}>
            <input type="hidden" name="id" value={state.id} />
            <button type="submit" className="btn-primary">
              <Check size={17} /> Accept
            </button>
          </form>
          <form action={declineConnection}>
            <input type="hidden" name="id" value={state.id} />
            <button type="submit" className="btn-secondary">
              Decline
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (state.kind === "declined" && !state.canRetry) {
    return <span className="inline-flex h-8 items-center text-sm text-muted">Request declined</span>;
  }

  return (
    <form action={send} className="flex flex-col gap-2">
      <input type="hidden" name="to_user" value={otherId} />
      {note && !writing && <input type="hidden" name="message" value={note} />}
      {writing && <textarea name="message" maxLength={300} rows={2} placeholder={`Say hi to ${name} (optional)`} className="textarea" />}
      <div className={`flex items-center gap-2 ${compact ? "flex-col items-stretch" : "flex-wrap"}`}>
        <ConnectButton compact={compact} primary={primary} />
        {!writing && !compact && (
          <button type="button" onClick={() => setWriting(true)} className="btn-ghost btn-sm">
            Add a note
          </button>
        )}
        <FormMessage state={sendState} />
      </div>
    </form>
  );
}
