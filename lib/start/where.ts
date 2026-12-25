// "Get started on Peerpop" (www.peerpop.in/start), the one link in the welcome chat. Pure, so it can be tested.
import type { Basic } from "@/lib/profile/basics";

export const START_PATH = "/start";

/** Where the link sends someone: sign in first; brands to their page; gaps → Edit profile; done → Discover. */
export function startDestination(s: { signedIn: boolean; brand: boolean; missing: readonly Basic[] }): string {
  if (!s.signedIn) return `/login?next=${encodeURIComponent(START_PATH)}`;
  if (s.brand) return "/brand";
  return s.missing.length ? "/settings/profile" : "/creators";
}
