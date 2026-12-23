import type { Language, Niche, Skill } from "@/lib/catalog";
import type { VideoPlatform } from "@/lib/videos/parse";

export type Profile = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  bio: string | null;
  city_slug: string | null;
  niches: Niche[];
  skills: Skill[];
  languages: Language[];
  open_to_collab: boolean;
  /** What they are open to, picked by them (SQL 41). Empty until they pick. */
  availability?: string[];
  is_listed: boolean;
  /** Only connections see posts, videos and channels. */
  is_private?: boolean;
};

export type PlatformAccount = {
  id: string;
  user_id: string;
  platform: "youtube" | "instagram";
  handle: string | null;
  url: string | null;
  source: "verified" | "self_reported";
  self_followers: number | null;
  self_avg_views: number | null;
  self_updated_at: string | null;
  /** When Peerpop checked the self-typed number by hand (SQL 39); cleared when the creator changes it. */
  checked_at?: string | null;
  stats?: AccountStats | null;
};

export type AccountStats = {
  followers: number | null;
  followers_hidden: boolean;
  avg_views_last10: number | null;
  uploads_per_week: number | null;
  growth_30d_abs: number | null;
  growth_30d_pct: number | null;
  computed_at: string;
};

/** The owner's view of their YouTube row while verifying. */
export type OwnYouTube = PlatformAccount & { verification_code: string | null; auto_share?: boolean };

export type ProfileVideo = {
  id: string;
  platform: VideoPlatform;
  url: string;
  external_id: string;
  title: string | null;
  thumbnail_url: string | null;
  position: number;
};

export type Contacts = {
  contact_email: string | null;
  contact_whatsapp: string | null;
  contact_note: string | null;
};

// Shape returned by every form action: field errors, or a success message.
export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
};
