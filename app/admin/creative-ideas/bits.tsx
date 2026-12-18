import type { IdeaStatus } from "@/lib/creative-ideas/rules";

const PILL: Record<IdeaStatus, string> = {
  draft: "bg-sunken text-muted",
  scheduled: "bg-info-soft text-info",
  published: "bg-ink text-brand",
  unpublished: "bg-danger-soft text-danger",
};

export function StatusPill({ status }: { status: IdeaStatus }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${PILL[status]}`}>{status}</span>;
}

/** "Mon, 21 Dec, 11:30 am" in India time. */
export function when(at: string) {
  return new Date(at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

/** A date for <input type="datetime-local">, in India time. */
export function localInput(at: Date) {
  const ist = new Date(at.getTime() + 5.5 * 3600_000);
  return ist.toISOString().slice(0, 16);
}
