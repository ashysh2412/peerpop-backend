"use client";

import { Ban, Camera, Link2, Mail, Phone, PlaySquare, UserRound } from "lucide-react";
import Image from "next/image";
import { YouTubeIcon } from "@/components/brand-icons";
import { useActionState } from "react";
import { IdentityFields, InterestFields, LinkFields } from "@/components/profile-fields";
import { PhotoUpload } from "@/components/photo-upload";
import { SaveBar } from "@/components/save-bar";
import { Field, FormMessage, SubmitButton, inputClass, secondaryButton } from "@/components/ui";
import type { Contacts, FormState, PlatformAccount, Profile, ProfileVideo } from "@/lib/profile/types";
import {
  addVideo,
  moveVideo,
  removeVideo,
  saveContacts,
  saveProfile,
  saveProfileLinks,
  setPhoto,
} from "./actions";

/** Each settings section's icon, matching the menu on the left. */
const ICONS: Record<string, (p: { size: number }) => React.ReactNode> = {
  photo: Camera,
  profile: UserRound,
  videos: PlaySquare,
  youtube: (p) => <YouTubeIcon size={p.size} />,
  platforms: Link2,
  contact: Phone,
  emails: Mail,
  blocked: Ban,
};

/** A settings section: icon, title and a line on what it's for, then its form. */
export function Card({ id, title, description, children }: { id?: string; title: string; description?: string; children: React.ReactNode }) {
  const Icon = id ? ICONS[id] : undefined;
  return (
    <section id={id} className="card flex scroll-mt-32 flex-col lg:scroll-mt-24 gap-5 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sunken text-ink" aria-hidden>
            <Icon size={18} />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function PhotoSection({ userId, photoPath }: { userId: string; photoPath: string | null }) {
  return (
    <Card id="photo" title="Photo" description="A clear face photo gets more replies than a logo.">
      <PhotoUpload userId={userId} initialPath={photoPath} name="photo_path" onUploaded={setPhoto} />
    </Card>
  );
}

export function ProfileSection({ profile }: { profile: Profile }) {
  const [state, action] = useActionState<FormState, FormData>(saveProfile, {});
  return (
    <Card id="profile" title="Details" description="Your name, bio, city and what you make.">
      <form action={action} className="flex flex-col gap-5">
        <IdentityFields profile={profile} errors={state.errors} />
        <InterestFields profile={profile} errors={state.errors} />
        <label className="flex items-center gap-3">
          <input type="hidden" name="is_listed" value="off" />
          <input
            type="checkbox"
            name="is_listed"
            value="on"
            defaultChecked={profile.is_listed}
            className="h-5 w-5 accent-[var(--brand)]"
          />
          <span>Show my profile in search</span>
        </label>
        <label className="flex items-start gap-3">
          <input type="hidden" name="is_private" value="off" />
          <input
            type="checkbox"
            name="is_private"
            value="on"
            defaultChecked={profile.is_private ?? false}
            className="mt-0.5 h-5 w-5 accent-[var(--brand)]"
          />
          <span>
            Private profile
            <span className="block text-sm text-muted">Only your connections see your posts, videos, photos and Instagram or YouTube. Others see your name, city and skills, so they can still send a request.</span>
          </span>
        </label>
        <SaveBar state={state} label="Save profile" />
      </form>
    </Card>
  );
}

export function LinksSection({ platforms }: { platforms: PlatformAccount[] }) {
  const [state, action] = useActionState<FormState, FormData>(saveProfileLinks, {});
  return (
    <Card id="platforms" title="Instagram & links" description="Your Instagram and other channels. Leave a field empty to remove it.">
      <form action={action} className="flex flex-col gap-5">
        <LinkFields platforms={platforms} errors={state.errors} />
        <SaveBar state={state} label="Save channels" />
      </form>
    </Card>
  );
}

const VIDEO_SOURCE = { youtube: "YouTube", instagram: "Instagram", drive: "Drive", vimeo: "Vimeo" } as const;

export function VideosSection({ videos }: { videos: ProfileVideo[] }) {
  const [state, action] = useActionState<FormState, FormData>(addVideo, {});
  return (
    <Card
      id="videos"
      title="Pinned videos"
      description='Show your best work at the top of your profile. Up to 6 videos from YouTube, Instagram, Google Drive or Vimeo. For a video on your phone, upload it to Google Drive, set sharing to "Anyone with the link", and paste that link here.'
    >
      {videos.length > 0 && (
        <ul className="flex flex-col gap-3">
          {videos.map((v, i) => (
            <li key={v.id} className="flex items-center gap-3">
              <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-sunken">
                {v.thumbnail_url ? (
                  <Image src={v.thumbnail_url} alt="" fill sizes="96px" className="object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center text-xs text-muted">{VIDEO_SOURCE[v.platform]}</span>
                )}
              </div>
              <a href={v.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-sm hover:underline">
                {v.title ?? v.url}
              </a>
              <form action={moveVideo} className="flex gap-1">
                <input type="hidden" name="id" value={v.id} />
                <button name="to" value={v.position - 1} disabled={i === 0} aria-label="Move up" className={secondaryButton}>
                  ↑
                </button>
                <button
                  name="to"
                  value={v.position + 1}
                  disabled={i === videos.length - 1}
                  aria-label="Move down"
                  className={secondaryButton}
                >
                  ↓
                </button>
              </form>
              <form action={removeVideo}>
                <input type="hidden" name="id" value={v.id} />
                <button className={secondaryButton}>Remove</button>
              </form>
            </li>
          ))}
        </ul>
      )}
      {videos.length < 6 && (
        <form action={action} className="flex flex-col gap-4">
          <Field label="Video link" name="video_url" error={state.errors?.video_url}>
            <input
              id="video_url"
              name="video_url"
              required
              inputMode="url"
              placeholder="YouTube, Instagram Reel, Google Drive or Vimeo link"
              aria-invalid={!!state.errors?.video_url}
              className={inputClass}
            />
          </Field>
          <Field label="Title (optional)" name="title">
            <input id="title" name="title" maxLength={200} className={inputClass} />
          </Field>
          <div className="flex items-center gap-4">
            <SubmitButton pendingText="Adding…" variant="secondary">Pin video</SubmitButton>
            <FormMessage state={state} />
          </div>
        </form>
      )}
    </Card>
  );
}

export function ContactsSection({ contacts }: { contacts: Contacts }) {
  const [state, action] = useActionState<FormState, FormData>(saveContacts, {});
  return (
    <Card
      id="contact"
      title="Contact details"
      description="Private. Only shown to creators after you accept their connection or project request."
    >
      <form action={action} className="flex flex-col gap-5">
        <Field label="Email" name="contact_email" error={state.errors?.contact_email}>
          <input
            id="contact_email"
            name="contact_email"
            type="email"
            defaultValue={contacts.contact_email ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="WhatsApp number" name="contact_whatsapp" error={state.errors?.contact_whatsapp}>
          <input
            id="contact_whatsapp"
            name="contact_whatsapp"
            type="tel"
            placeholder="+91 98765 43210"
            defaultValue={contacts.contact_whatsapp ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="Note (optional)" name="contact_note" hint='For example, "DM me on Instagram first".' error={state.errors?.contact_note}>
          <input
            id="contact_note"
            name="contact_note"
            maxLength={200}
            defaultValue={contacts.contact_note ?? ""}
            className={inputClass}
          />
        </Field>
        <SaveBar state={state} label="Save contact details" />
      </form>
    </Card>
  );
}
