"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/ui";
import type { FormState } from "@/lib/profile/types";
import { refreshNumbers, scheduleTonight, sendTestToMe } from "./actions";

export function TestButton() {
  const [state, action] = useActionState<FormState>(sendTestToMe, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <SubmitButton pendingText="Sending test…" variant="secondary">Send a test to me</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function RefreshButton() {
  const [state, action] = useActionState<FormState>(refreshNumbers, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <SubmitButton pendingText="Updating… (up to 2 minutes)" variant="secondary">Refresh numbers</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function ScheduleButton({ count, label }: { count: number; label: string }) {
  const [sure, setSure] = useState(false);
  const [state, action] = useActionState<FormState>(scheduleTonight, {});
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="flex flex-col gap-2">
      {sure ? (
        <div className="flex flex-wrap gap-2">
          <SubmitButton pendingText="Sending… (about 2 minutes, keep this page open)">{label === "now" ? `Yes, send ${count} emails now` : `Yes, schedule ${count} emails for ${label}`}</SubmitButton>
          <button type="button" className="btn-secondary" onClick={() => setSure(false)}>Cancel</button>
        </div>
      ) : (
        <button type="button" className="btn-primary" disabled={count === 0} onClick={() => setSure(true)}>
          {label === "now" ? "Send to everyone now" : `Schedule for ${label}`}
        </button>
      )}
      <FormMessage state={state} />
    </form>
  );
}
