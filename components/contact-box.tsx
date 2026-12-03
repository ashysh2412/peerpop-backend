import { Mail, MessageCircle, StickyNote } from "lucide-react";
import type { Contacts } from "@/lib/profile/types";

/** Contact details, shown once two creators are connected or a collab interest is accepted. */
export function ContactBox({
  name,
  contact,
  inset = false,
  plain = false,
}: {
  name: string;
  contact: Contacts;
  /** Inside another card: a light well, not a card in a card. */
  inset?: boolean;
  /** Just the buttons and note: the surrounding section already has a "Contact" heading. */
  plain?: boolean;
}) {
  return (
    <section className={plain ? "flex flex-col gap-3" : inset ? "flex flex-col gap-3 rounded-xl bg-sunken p-4" : "card flex flex-col gap-3 p-5"}>
      {!plain && <h2 className="text-sm font-semibold text-ink">Contact {name}</h2>}
      <div className="flex flex-wrap gap-2">
        {contact.contact_whatsapp && (
          <a
            href={`https://wa.me/${contact.contact_whatsapp.replace("+", "")}`}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary btn-sm"
          >
            <MessageCircle size={15} /> WhatsApp {contact.contact_whatsapp}
          </a>
        )}
        {contact.contact_email && (
          <a href={`mailto:${contact.contact_email}`} className="btn-secondary btn-sm">
            <Mail size={15} /> {contact.contact_email}
          </a>
        )}
      </div>
      {contact.contact_note && (
        <p className="flex gap-2 text-sm text-ink">
          <StickyNote size={15} className="mt-0.5 shrink-0" /> {contact.contact_note}
        </p>
      )}
    </section>
  );
}
