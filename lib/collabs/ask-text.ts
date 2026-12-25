// The second chat a new member gets from the Peerpop account, right after the welcome:
// "what kind of collab partner do you need?" Pure, so it can be tested and previewed on Admin.

/** Only asks what kind of partner they want; the form itself asks for missing profile details after they choose. */
export function collabAskText(name: string | null): string {
  const first = name?.trim().split(/\s+/)[0];
  return `Hi${first ? ` ${first}` : ""}, what kind of collab partner are you looking for?

Choose a few options and we'll find you one:
www.peerpop.in/collabs/new

– Team Peerpop
Ek reel. Do audience.`;
}

/** The first chat (welcome) when the collab ask follows it: short, Hinglish, no to-do list (chat 2 has that). */
export const WELCOME_HI = `Hi {name}! 👋 Welcome to Peerpop.

Collab with creators like you and grow together.

– Team Peerpop
Ek reel. Do audience.`;

/** One chat instead of two: the welcome and the collab-partner steps together (wording B, user pick 7 Dec). */
export const WELCOME_COLLAB_TEXT = `Hi {name}, welcome to Peerpop! Let's find your first collab partner.

1. Tap this link: www.peerpop.in/collabs/new
2. Choose the kind of partner you want
3. Creators who match will reply "I'm in"

– Team Peerpop
Ek reel. Do audience.`;

/** Every version of the one message (old and new wording) carries the form link, so "already got it" is read from that. */
export const ONE_MESSAGE_MARKER = "peerpop.in/collabs/new";

/** A line in every 24 Dec welcome (it has no form link), so "already got it" still works. */
export const WELCOME_2412_MARKER = "You are now part of a growing community of creators.";
/** The closing line of the first 24 Dec welcomes (sent ~12:01-2:00 PM IST), before it became the slogan. */
const WELCOME_2412_OLD_CLOSE = "Your talent. Your network. Your future.";

/** Every marker of the one automatic message, old and new. Someone with any of them is done. */
export const ONE_MESSAGE_MARKERS = [ONE_MESSAGE_MARKER, WELCOME_2412_MARKER, WELCOME_2412_OLD_CLOSE] as const;

/**
 * The one automatic welcome chat, in the owner's own words (24 Dec 2026). Sent once, to new members only.
 * With no name, the first line is just "Welcome to Peerpop! 👋".
 */
export function welcomeText(name: string | null): string {
  const first = name?.trim().split(/\s+/)[0];
  return `Welcome to Peerpop${first ? `, ${first}` : ""}! 👋
${WELCOME_2412_MARKER}

• Meet and connect with other creators.
• Share your work and celebrate your achievements.
• Find brand deals and creative projects.
• Discover creator news and upcoming events.
• Learn from others and grow together.

No matter how many followers you have, you belong here.

Start building your network today.

Get Started: www.peerpop.in/start

Ek reel. Do audience.
Team Peerpop`;
}
