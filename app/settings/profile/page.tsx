import type { Metadata } from "next";
import { SettingsShell } from "@/components/settings-shell";
import { ProfileLink } from "@/components/profile-link";
import { Suspense } from "react";
import { SettingsSkeleton } from "@/components/skeleton";
import {
  getOwnContacts,
  getOwnPlatforms,
  getVideos,
  requireUser,
} from "@/lib/profile/data";
import { ensureProfile } from "@/lib/profile/ensure";
import {
  ContactsSection,
  LinksSection,
  PhotoSection,
  ProfileSection,
  VideosSection,
} from "./sections";
import { YouTubeSection } from "./youtube-section";
import { BlockedList } from "@/components/blocked-list";
import { getEmailSettings } from "@/lib/email/settings";
import { EmailSection } from "./email-section";

export const metadata: Metadata = { title: "Edit profile · Peerpop" };

export default function SettingsProfilePage() {
  return (
    <main className="page">
      <Suspense fallback={<SettingsSkeleton />}>
        <Settings />
      </Suspense>
    </main>
  );
}

async function Settings() {
  const { supabase, user } = await requireUser("/settings/profile");
  const { profile } = await ensureProfile(supabase, user);
  const [platforms, videos, contacts, emailSettings] = await Promise.all([
    getOwnPlatforms(supabase, user.id),
    getVideos(supabase, user.id),
    getOwnContacts(supabase, user.id),
    getEmailSettings(supabase, user.id),
  ]);

  return (
    <SettingsShell
      current="profile"
      me={{
        handle: profile.handle,
        name: profile.display_name,
        photo: profile.photo_path,
      }}
      title="Edit profile"
      subtitle="What creators and brands see when they open your profile."
    >
      <ProfileLink handle={profile.handle} editable />
      <PhotoSection userId={user.id} photoPath={profile.photo_path} />
      <ProfileSection profile={profile} />
      <VideosSection videos={videos} />
      <YouTubeSection
        account={platforms.find((p) => p.platform === "youtube")}
      />
      <LinksSection platforms={platforms} />
      <ContactsSection contacts={contacts} />
      <EmailSection settings={emailSettings} />
      <BlockedList supabase={supabase} />
    </SettingsShell>
  );
}
