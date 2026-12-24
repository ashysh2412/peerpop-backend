/** Bell notifications that don't get their own email, so the daily summary covers them. */
/** "new_member" left out (6 Dec): it went to almost everyone daily and used up the free email limit. */
/** Only things a real person did for you (6 Dec, user: fewer emails). Likes and collab alerts stay in the app bell. */
export const DIGEST_KINDS = ["post_comment", "group_request", "group_accepted"] as const;

const LINES: Record<(typeof DIGEST_KINDS)[number] | "messages" | "new_member" | "post_like" | "collab_new", [string, string]> = {
  messages: ["unread message", "unread messages"],
  post_like: ["new like on your posts", "new likes on your posts"],
  post_comment: ["new comment on your posts", "new comments on your posts"],
  collab_new: ["new project call that may suit you", "new project calls that may suit you"],
  new_member: ["new creator near you or in your niche", "new creators near you or in your niche"],
  group_request: ["request to join your group", "requests to join your groups"],
  group_accepted: ["group accepted you", "groups accepted you"],
};

/** "3 new likes on your posts" and so on, biggest first. Pure, so it can be tested. */
export function digestLines(counts: Partial<Record<keyof typeof LINES, number>>) {
  return (Object.entries(counts) as [keyof typeof LINES, number][])
    .filter(([kind, n]) => n > 0 && LINES[kind])
    .sort((a, b) => b[1] - a[1])
    .map(([kind, n]) => `${n} ${LINES[kind][n === 1 ? 0 : 1]}`);
}
