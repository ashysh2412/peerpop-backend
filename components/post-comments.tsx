"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { addComment, deleteComment, loadComments } from "@/app/posts/actions";
import type { Comment } from "@/lib/feed/data";
import type { FormState } from "@/lib/profile/types";
import { Avatar } from "./avatar";
import { FormMessage, SubmitButton } from "./ui";
import { updatedLabel } from "./youtube-stats";

/**
 * The footer of a post in a feed: Like, and a Comment button that opens the thread right under
 * the post instead of going to the post's own page. Comments load the first time it opens.
 */
export function PostFooter({
  postId,
  postAuthorId,
  count,
  like,
  canComment = true,
}: {
  /** False for brand logins: they can read comments but not write one. */
  canComment?: boolean;
  postId: string;
  postAuthorId: string;
  count: number;
  /** The Like button, rendered by the server. */
  like: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<{ me: string; comments: Comment[] } | null>(null);
  const [loading, startLoading] = useTransition();
  const shown = data ? data.comments.length : count;

  const reload = () =>
    startLoading(async () => {
      setData(await loadComments(postId));
    });

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !data) reload();
  };

  return (
    <>
      <footer className="-mx-2 flex items-center gap-1 border-t border-line pt-1.5">
        {like}
        <button type="button" onClick={toggle} aria-expanded={open} className={`btn-ghost btn-sm ${open ? "bg-sunken text-ink" : ""}`}>
          <MessageCircle size={17} /> Comment
          {shown > 0 && <span className="tabular-nums">{shown}</span>}
        </button>
      </footer>
      {open && (
        <section aria-label="Comments" className="flex flex-col gap-3 border-t border-line pt-3 pb-3">
          {!data ? (
            <p className="text-sm text-muted">{loading ? "Loading comments…" : ""}</p>
          ) : (
            <>
              {data.comments.length === 0 && <p className="text-sm text-muted">{canComment ? "No comments yet. Be the first." : "No comments yet."}</p>}
              {data.comments.length > 0 && (
                <ul className="flex flex-col gap-3">
                  {data.comments.map((c) => (
                    <CommentRow key={c.id} c={c} canDelete={data.me === c.author_id || data.me === postAuthorId} onDeleted={reload} />
                  ))}
                </ul>
              )}
            </>
          )}
          {canComment && <InlineCommentForm postId={postId} onPosted={reload} />}
        </section>
      )}
    </>
  );
}

function CommentRow({ c, canDelete, onDeleted }: { c: Comment; canDelete: boolean; onDeleted: () => void }) {
  const [pending, start] = useTransition();
  const author = c.author!;
  return (
    <li className={`flex gap-2.5 ${pending ? "opacity-50" : ""}`}>
      <Link href={`/creators/${author.handle}`} className="shrink-0">
        <Avatar path={author.photo_path} name={author.display_name} size={32} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl rounded-tl-sm bg-sunken px-3.5 py-2">
          <Link href={`/creators/${author.handle}`} className="text-sm font-semibold hover:underline">
            {author.display_name}
          </Link>
          <p className="text-sm break-words whitespace-pre-wrap">{c.body}</p>
        </div>
        <p className="mt-1 flex gap-3 px-1 text-xs text-muted">
          <span suppressHydrationWarning>{updatedLabel(c.created_at)}</span>
          {canDelete && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const form = new FormData();
                  form.set("id", c.id);
                  await deleteComment(form);
                  onDeleted();
                })
              }
              className="font-medium hover:text-ink hover:underline"
            >
              Delete
            </button>
          )}
        </p>
      </div>
    </li>
  );
}

function InlineCommentForm({ postId, onPosted }: { postId: string; onPosted: () => void }) {
  const [state, action] = useActionState<FormState, FormData>(addComment, {});
  const form = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (state.ok) {
      form.current?.reset();
      onPosted();
    }
    // Only when a new result arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  useEffect(() => field.current?.focus({ preventScroll: true }), []);

  return (
    <form ref={form} action={action} className="flex flex-col gap-2">
      <input type="hidden" name="post_id" value={postId} />
      <textarea
        ref={field}
        name="body"
        required
        maxLength={1000}
        rows={1}
        placeholder="Write a comment…"
        className="textarea min-h-10 border-line bg-surface py-2 focus:border-field focus:bg-card focus:ring-0"
        onKeyDown={(e) => {
          // Enter posts, Shift+Enter adds a new line, like most chat boxes.
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <div className="flex items-center gap-3">
        <SubmitButton pendingText="Posting…">
          Comment
        </SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
