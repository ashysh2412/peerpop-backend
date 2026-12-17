import { Star } from "lucide-react";
import { toggleShortlist } from "@/app/admin/shortlist-actions";

/** Admin-only star: adds or removes a creator from the admin's Shortlist. Never shown to members. */
export function ShortlistStar({ userId, on, className = "" }: { userId: string; on: boolean; className?: string }) {
  return (
    <form action={toggleShortlist} className={className}>
      <input type="hidden" name="user_id" value={userId} />
      <input type="hidden" name="on" value={on ? "0" : "1"} />
      <button className={`${on ? "btn-primary" : "btn-secondary"} btn-sm w-full`} title={on ? "Remove from Shortlist" : "Add to Shortlist"}>
        <Star size={15} className={on ? "fill-current" : ""} /> {on ? "Shortlisted" : "Shortlist"}
      </button>
    </form>
  );
}
