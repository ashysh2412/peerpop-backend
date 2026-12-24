"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/ui";
import type { LifecycleKind } from "@/lib/email/lifecycle/rules";
import type { FormState } from "@/lib/profile/types";
import { lifecycleTestToMe } from "./actions";

export function LifecycleTestButton({ kind }: { kind: LifecycleKind }) {
  const [state, action] = useActionState<FormState, FormData>(lifecycleTestToMe, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="kind" value={kind} />
      <SubmitButton pendingText="Sending test…" variant="secondary">
        Send a test to me
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
