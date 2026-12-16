import { BriefcaseBusiness } from "lucide-react";
import Link from "next/link";
import type { BrandChat } from "@/lib/brand-collabs/data";
import { orgTypeLabel } from "@/lib/org/catalog";

/** A creator's chats with brands and agencies, above their creator chats on Messages. */
export function BrandChatsCard({ chats }: { chats: BrandChat[] }) {
  return (
    <section className="card p-2">
      <h2 className="flex items-center gap-2 px-3 pt-3 pb-2 font-semibold">
        <BriefcaseBusiness size={18} /> Brand chats
      </h2>
      <ul>
        {chats.map((c) => (
          <li key={c.org_id}>
            <Link href={`/messages/brand/${c.org_id}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-sunken">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-base font-bold text-brand" aria-hidden>
                {c.org_name.trim().charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`flex items-center gap-1.5 truncate ${c.unread ? "font-semibold" : "font-medium"}`}>
                  {c.org_name}
                  <span className="rounded-full bg-brand px-1.5 py-px text-[11px] font-semibold text-ink">{orgTypeLabel(c.org_type)}</span>
                </span>
                <span className="block truncate text-sm text-muted">
                  {c.last_from_me ? "You: " : ""}
                  {c.last_body}
                </span>
              </span>
              {c.unread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-bold text-ink">{c.unread}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
