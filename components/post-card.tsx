import { postTypeTag } from "@/lib/feed/post-types";
import { Heart, MessageCircle, Trash2 } from "lucide-react";
import Link from "next/link";
import { PostClick } from "./post-click";
import { PostFooter } from "./post-comments";
import { deletePost } from "@/app/posts/actions";
import { CITIES, labelFor } from "@/lib/catalog";
import { POST_IMAGE_BUCKET, POST_VIDEO_BUCKET, type FeedPost } from "@/lib/feed/data";
import { parseVideoUrl } from "@/lib/videos/parse";
import { Avatar } from "./avatar";
import { LikeButton } from "./like-button";
import { EditPostButton, PostText } from "./post-edit";
import { FittedPhoto, PhotoCarousel } from "./photo-carousel";
import { PostCreators } from "./post-creators";
import { SpotlightPost } from "./spotlight-post";
import { VideoEmbed } from "./video-embed";
import { updatedLabel } from "./youtube-stats";

export function postImageUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${POST_IMAGE_BUCKET}/${path}`;
}

function postVideoUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${POST_VIDEO_BUCKET}/${path}`;
}

const CARD = "group card flex flex-col gap-3 p-4 pb-2 sm:p-5 sm:pb-2";

function PlainArticle({ className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return <article className={className}>{children}</article>;
}

/** One post as it appears in the feed and on its own page. */
export function PostCard({
  post,
  me,
  now,
  linkToPost = true,
  canModerate = false,
}: {
  post: FeedPost;
  me: string | null;
  now: number;
  linkToPost?: boolean;
  canModerate?: boolean;
}) {
  const video = post.link_url ? parseVideoUrl(post.link_url) : null;
  // In a feed the whole post opens its own page and comments open inline; on its own page it's a plain card.
  const Wrapper = linkToPost ? PostClick : PlainArticle;
  const city = post.author_city ? labelFor(CITIES, post.author_city) : null;
  return (
    <Wrapper href={`/posts/${post.id}`} className={`${CARD}${linkToPost ? " cursor-pointer" : ""}`}>
      <header className="flex items-center gap-3">
        <Link href={`/creators/${post.author_handle}`}>
          <Avatar path={post.author_photo} name={post.author_name} size={44} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2">
            <Link href={`/creators/${post.author_handle}`} className="truncate font-bold hover:underline">
              {post.author_name}
            </Link>
            {post.is_connection && <span className="chip py-0.5 text-xs">Connection</span>}
          </p>
          <p className="truncate text-xs text-muted">
            {city && `${city} · `}
            <Link href={`/posts/${post.id}`} className="hover:underline">
              {updatedLabel(post.created_at, now)}
            </Link>
            {postTypeTag(post.post_type) && ` · ${postTypeTag(post.post_type)}`}
          </p>
        </div>
        {me === post.author_id && !post.spotlight && <EditPostButton postId={post.id} />}
        {(me === post.author_id || canModerate) && (
          <form action={deletePost}>
            <input type="hidden" name="id" value={post.id} />
            <button aria-label="Delete post" className="btn-ghost btn-sm h-9 w-9 px-0">
              <Trash2 size={16} />
            </button>
          </form>
        )}
      </header>

      {/* A Peerpop post that lists creators opens with its category and Connect list. */}
      {!post.spotlight && <PostCreators text={post.body} authorId={post.author_id} me={me} />}

      {post.spotlight ? (
        <SpotlightPost block={post.spotlight} postId={post.id} me={me} now={now} />
      ) : (
      <PostText
        postId={post.id}
        authorId={post.author_id}
        text={post.body}
        images={post.image_path ? [post.image_path, ...(post.more_images ?? [])] : []}
        link={post.link_url}
        expandable={linkToPost}
        editable={me === post.author_id}
      />
      )}

      {/* Hidden while the author edits, since the editor shows the photos and link itself. */}
      {post.video_path && (
        <div className="overflow-hidden rounded-2xl bg-ink group-data-[editing]:hidden">
          <video src={postVideoUrl(post.video_path)} controls playsInline preload="metadata" className="mx-auto max-h-[640px] w-full" />
        </div>
      )}

      {(post.image_path || post.link_url) && (
        <div className="flex flex-col gap-3 group-data-[editing]:hidden">
          {post.image_path && (post.more_images?.length ?? 0) > 0 ? (
            <PhotoCarousel urls={[post.image_path, ...(post.more_images ?? [])].map(postImageUrl)} />
          ) : (
            post.image_path && (
              <div className="relative aspect-[4/5] max-h-[560px] w-full overflow-hidden rounded-2xl bg-sunken">
                <FittedPhoto src={postImageUrl(post.image_path)} />
              </div>
            )
          )}
          {video ? (
            <div>
              <VideoEmbed
                compact={linkToPost}
                video={{
                  id: post.id,
                  platform: video.platform,
                  url: video.url,
                  external_id: video.externalId,
                  title: null,
                  thumbnail_url: video.thumbnailUrl,
                  position: 0,
                }}
              />
            </div>
          ) : (
            post.link_url && (
              <a
                href={post.link_url}
                target="_blank"
                rel="noreferrer nofollow"
                className="truncate rounded-2xl bg-sunken px-4 py-3 text-sm font-medium text-brand-ink hover:underline"
              >
                {post.link_url.replace(/^https?:\/\//, "")}
              </a>
            )
          )}
        </div>
      )}

      {linkToPost ? (
        <PostFooter
          postId={post.id}
          postAuthorId={post.author_id}
          count={post.comment_count}
          canComment={!!me}
          like={
            me ? (
              <LikeButton postId={post.id} liked={post.liked_by_me} count={post.like_count} />
            ) : (
              <span className="btn-ghost btn-sm pointer-events-none"><Heart size={16} /> {post.like_count}</span>
            )
          }
        />
      ) : (
        <footer className="-mx-2 flex items-center gap-1 border-t border-line pt-1.5">
          {me ? (
            <LikeButton postId={post.id} liked={post.liked_by_me} count={post.like_count} />
          ) : (
            <span className="btn-ghost btn-sm pointer-events-none"><Heart size={16} /> {post.like_count}</span>
          )}
          <span className="btn-ghost btn-sm pointer-events-none">
            <MessageCircle size={17} /> {post.comment_count} {post.comment_count === 1 ? "comment" : "comments"}
          </span>
        </footer>
      )}
    </Wrapper>
  );
}
