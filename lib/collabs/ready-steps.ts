/**
 * What a partner needs to see before saying yes to a collab, in the order we ask for it.
 * "Insta page" = a linked Instagram (or YouTube) page with its follower count, so the followers
 * can be checked on the page itself.
 */
export const COLLAB_READY_STEPS = ["City", "Niche", "Insta page"] as const;
export type CollabReadyStep = (typeof COLLAB_READY_STEPS)[number];
