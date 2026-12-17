import type { Metadata } from "next";
import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { CommentForm } from "@/components/comment-form";
import { PostCard } from "@/components/post-card";
import { updatedLabel } from "@/components/youtube-stats";
import { getComments, getPost } from "@/lib/feed/data";
import { createClient } from "@/lib/supabase/server";
import { deleteComment } from "../actions";
import { getSessionUser } from "@/lib/supabase/session";
import { PostPageSkeleton } from "@/components/skeleton";
import { AppShell, loadViewer } from "@/components/app-shell";
import { CollabsRail, RailSection } from "@/components/rail";
import { CITIES, labelFor } from "@/lib/catalog";
import { listCollabs } from "@/lib/collabs/data";

export const metadata: Metadata = { title: "Post · Peerpop" };

function currentTime() {
  return Date.now();
}

export default function PostPage({ params }: PageProps<"/posts/[id]">) {
  return (
    <main className="page">
      <Suspense fallback={<PostPageSkeleton />}>
        <Post params={params} />
      </Suspense>
    </main>
  );
}

async function Post({ params }: { params: PageProps<"/posts/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);
  const me = user?.id ?? null;
  const [post, comments] = await Promise.all([getPost(supabase, me, id), getComments(supabase, id)]);
  if (!post) notFound();
  const now = currentTime();
  const [{ shell, brand }, { collabs }] = user
    ? await Promise.all([loadViewer(supabase, user), listCollabs(supabase, { city: null, niche: null, role: null }, 0, new Date(now).toISOString())])
    : [{ shell: null, brand: null }, { collabs: [] }];
  // Brands and agencies can read posts but not like or comment (yet).
  const canAct = !!me && !brand;

  // Right column: who wrote it (one tap to their profile or a message), then open collabs.
  const right = (
    <>
      <RailSection title="Posted by">
        <Link href={`/creators/${post.author_handle}`} className="flex items-center gap-3">
          <Avatar path={post.author_photo} name={post.author_name} size={48} />
          <span className="min-w-0">
            <span className="block truncate font-semibold hover:underline">{post.author_name}</span>
            {post.author_city && <span className="block text-sm text-muted">{labelFor(CITIES, post.author_city)}</span>}
          </span>
        </Link>
        <Link href={`/creators/${post.author_handle}`} className="btn-secondary btn-sm">
          View profile
        </Link>
      </RailSection>
      <CollabsRail collabs={collabs.slice(0, 4)} />
    </>
  );

  return (
    <AppShell shell={shell} brand={brand} right={right}>
      <BackLink href={brand ? "/brand" : "/home"}>Back to feed</BackLink>
      <PostCard post={post} me={canAct ? me : null} now={now} linkToPost={false} />
      <section className="card flex flex-col gap-5 p-4 sm:p-5">
        {canAct ? (
          <CommentForm postId={post.id} />
        ) : brand ? null : (
          <Link href={`/login?next=/posts/${post.id}`} className="btn-secondary self-start">
            Sign in to comment
          </Link>
        )}
        {comments.length === 0 && <p className="text-sm text-muted">No comments yet.</p>}
        <ul className="flex flex-col gap-4">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Link href={`/creators/${c.author!.handle}`}>
                <Avatar path={c.author!.photo_path} name={c.author!.display_name} size={32} />
              </Link>
              <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-sunken px-3.5 py-2.5">
                <p className="text-sm">
                  <Link href={`/creators/${c.author!.handle}`} className="font-semibold hover:underline">
                    {c.author!.display_name}
                  </Link>
                  <span className="ml-2 text-xs text-muted">{updatedLabel(c.created_at, now)}</span>
                </p>
                <p className="whitespace-pre-wrap break-words text-sm">{c.body}</p>
              </div>
              {(me === c.author_id || me === post.author_id) && (
                <form action={deleteComment}>
                  <input type="hidden" name="id" value={c.id} />
                  <button className="text-xs text-muted hover:underline">Delete</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
