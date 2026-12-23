"use client";

import { Plus, X } from "lucide-react";
import Link from "next/link";
import { useModalDialog } from "./use-modal-dialog";
import { CollabForm } from "./collab-form";

/**
 * "Post a collab" that opens the form in a modal (full screen on phones) instead of a new page.
 * Signed-out visitors get a plain link to /collabs/new, which sends them to log in first.
 * After posting, the form's action redirects to the new collab, which closes the modal.
 */
export function PostCollabButton({
  city,
  missing,
  signedIn,
  className = "btn-primary",
  ariaLabel,
  children,
}: {
  city: string | null;
  /** What the member must add to their profile before posting (empty = can post). */
  missing?: readonly string[];
  signedIn: boolean;
  className?: string;
  ariaLabel?: string;
  children?: React.ReactNode;
}) {
  const dialog = useModalDialog();
  const label = children ?? (
    <>
      <Plus size={18} /> Post a project
    </>
  );
  const open = () => {
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    // The form is tick boxes now, so start at the heading (no keyboard thrown up on phones).
    d.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  };
  if (!signedIn)
    return (
      <Link href="/collabs/new" className={className} aria-label={ariaLabel}>
        {label}
      </Link>
    );
  return (
    <>
      <button type="button" onClick={open} className={className} aria-label={ariaLabel}>
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="post-collab-title"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-card p-0 text-ink backdrop:bg-black/40 backdrop:backdrop-blur-[2px] sm:h-fit sm:max-h-[90dvh] sm:w-[min(640px,calc(100vw-32px))] sm:rounded-2xl sm:shadow-2xl"
      >
        {/* The whole dialog scrolls (one scroll area works in every browser, Safari included); the header stays on top. */}
        <div className="flex min-h-full flex-col">
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-card px-5 py-4 sm:px-6">
            <div>
              <h2 id="post-collab-title" tabIndex={-1} className="text-lg font-semibold outline-none!">
                Post a project
              </h2>
              <p className="text-sm text-muted">Choose a few options and we&apos;ll find you a collab partner.</p>
            </div>
            <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="btn-ghost h-9 w-9 shrink-0 px-0">
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 px-5 py-5 sm:px-6">
            <CollabForm city={city} missing={missing} />
          </div>
        </div>
      </dialog>
    </>
  );
}
