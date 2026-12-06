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

/** One chat instead of two: the welcome and the collab-partner question together. */
export const WELCOME_COLLAB_TEXT = `Hi {name}! 👋 Welcome to Peerpop.

What kind of collab partner are you looking for? Choose a few options and we'll find you one:
www.peerpop.in/collabs/new

– Team Peerpop
Ek reel. Do audience.`;
