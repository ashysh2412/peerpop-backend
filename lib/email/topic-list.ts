/** The kinds of email a member can turn on or off. */
export type EmailTopic = "messages" | "network" | "collabs" | "digest" | "updates";
export const EMAIL_TOPICS: EmailTopic[] = ["messages", "network", "collabs", "digest", "updates"];

/** How each kind of email is named on the settings and unsubscribe pages. */
export const TOPIC_LABELS = {
  messages: ["New messages", "When a connection messages you. At most one email per chat every few hours."],
  network: ["Connection requests", "When someone wants to connect, or accepts your request."],
  collabs: ["Projects", "Interest in your projects, being accepted, new project calls that need your skills, and new brand deals."],
  digest: ["Daily summary", "One email a day about likes, comments, new creators and anything else you missed."],
  updates: ["Peerpop updates", "The weekly Creator Industry email (news, brand deals, events), plus one welcome email and one profile tip when you join."],
} as const;
