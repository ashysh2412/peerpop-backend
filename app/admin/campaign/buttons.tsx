"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/ui";
import type { FormState } from "@/lib/profile/types";
import { refreshNumbers, sendTestToMe } from "./actions";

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
      <SubmitButton pendingText="Updating…" variant="secondary">Refresh numbers</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
