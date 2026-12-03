/** Which part of My network is showing. */
export type NetworkTab = "all" | "requested" | "connected";

/** Reads ?tab=, keeping old links (?tab=received, ?tab=sent) working. */
export function parseNetworkTab(raw: unknown): NetworkTab {
  if (raw === "connected") return "connected";
  if (raw === "requested" || raw === "requests" || raw === "received" || raw === "sent") return "requested";
  return "all";
}

/** The Network page's address for a tab, with a chat open beside the list. Used on server and client. */
export function networkHref(tab: NetworkTab, chatWith?: string | null) {
  const q = new URLSearchParams();
  if (tab !== "all") q.set("tab", tab);
  if (chatWith) q.set("with", chatWith);
  return q.size ? `/network?${q}` : "/network";
}
