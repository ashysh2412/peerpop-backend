"use client";

import { useActionState, useEffect } from "react";
import { expressInterest } from "@/app/collabs/actions";
import type { FormState } from "@/lib/profile/types";
import { ProfileFirst } from "./brand-collabs-list";
import { useModalDialog } from "./use-modal-dialog";
import { FormMessage, SubmitButton } from "./ui";

/**
 * "I'm interested" on a creator project. Only with a complete profile (city, niche, Instagram or YouTube
 * with followers; owner, 25 Dec): a popup asks for whatever is missing, saves it and sends the interest in one go.
 */
export function InterestForm({ postId, missing = [] }: { postId: string; missing?: readonly string[] }) {
  const [state, action] = useActionState<FormState, FormData>(expressInterest, {});
  const popup = useModalDialog();
  const e = state.errors ?? {};

  // The server still needs a profile detail: show the popup again with the message.
  useEffect(() => {
    if (e.p_needed && !popup.current?.open) popup.current?.showModal();
    if (state.ok) popup.current?.close();
  }, [state, e.p_needed, popup]);

  const onSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    const fromPopup = (ev.nativeEvent as SubmitEvent).submitter?.hasAttribute("data-popup");
    if (missing.length && !fromPopup) {
      ev.preventDefault();
      popup.current?.showModal();
    }
  };

  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-3">
      <input type="hidden" name="post_id" value={postId} />
      <textarea name="message" maxLength={300} rows={3} placeholder="Say why you'd be a good fit (optional)" className="textarea" />
      <div className="flex items-center gap-4">
        <SubmitButton pendingText="Sending…">I&apos;m interested</SubmitButton>
        {!e.p_needed && <FormMessage state={state} />}
      </div>
      {missing.length > 0 && (
        <ProfileFirst
          popup={popup}
          missing={missing}
          errors={e}
          why="Creators check your profile before they pick you. Add these and your interest is sent right away."
          save="Save and send my interest"
        />
      )}
    </form>
  );
}
