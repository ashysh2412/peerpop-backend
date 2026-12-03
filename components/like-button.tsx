"use client";

import { Heart } from "lucide-react";
import { useState } from "react";
import { toggleLike } from "@/app/posts/actions";

/**
 * Like / Unlike for a post. The heart flips straight away and stays flipped: the click is kept in
 * local state (not useOptimistic, which snaps back to the server's old value once the save finishes,
 * because the page isn't re-fetched after a like). If the save fails, it flips back.
 */
export function LikeButton({ postId, liked, count }: { postId: string; liked: boolean; count: number }) {
  const [state, setState] = useState({ liked, count });
  // When the server sends fresh values (page refresh, new post data), use them.
  const [fromServer, setFromServer] = useState({ liked, count });
  if (fromServer.liked !== liked || fromServer.count !== count) {
    setFromServer({ liked, count });
    setState({ liked, count });
  }

  async function onClick() {
    const before = state;
    const next = !state.liked;
    setState({ liked: next, count: Math.max(0, state.count + (next ? 1 : -1)) });
    try {
      const ok = await toggleLike(postId, next);
      // toggleLike returns true when a like saved; false for an unlike (always) or a failed like.
      if (next && !ok) setState(before);
    } catch {
      setState(before);
    }
  }

  return (
    <button type="button" onClick={onClick} aria-pressed={state.liked} className={`btn-ghost btn-sm ${state.liked ? "text-notify hover:text-notify" : ""}`}>
      <Heart size={17} className={state.liked ? "fill-current" : ""} />
      {state.liked ? "Liked" : "Like"}
      {state.count > 0 && <span className="tabular-nums">{state.count}</span>}
    </button>
  );
}
