"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/ui";
import type { FormState } from "@/lib/profile/types";
import { newsRefresh, newsSendAll, newsTestToMe } from "./actions";

export function NewsTestButton() {
  const [state, action] = useActionState<FormState>(newsTestToMe, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <SubmitButton pendingText="Sending test…" variant="secondary">Send a test to me</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function NewsRefreshButton() {
  const [state, action] = useActionState<FormState>(newsRefresh, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <SubmitButton pendingText="Updating…" variant="secondary">Refresh numbers</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function NewsSendButton({ count }: { count: number }) {
  const [sure, setSure] = useState(false);
  const [state, action] = useActionState<FormState>(newsSendAll, {});
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="flex flex-col gap-2">
      {sure ? (
        <div className="flex flex-wrap gap-2">
          <SubmitButton pendingText="Sending… (under a minute, keep this page open)">{`Yes, send ${count} emails now`}</SubmitButton>
          <button type="button" className="btn-secondary" onClick={() => setSure(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" className="btn-primary" disabled={count === 0} onClick={() => setSure(true)}>
          Send to all {count} members
        </button>
      )}
      <FormMessage state={state} />
    </form>
  );
}
