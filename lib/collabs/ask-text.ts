// The second chat a new member gets from the Peerpop account, right after the welcome:
// "what kind of collab partner do you need?" Pure, so it can be tested and previewed on Admin.

/** Only asks what kind of partner they want; the form itself asks for missing profile details after they choose. */
export function collabAskText(name: string | null): string {
  const first = name?.trim().split(/\s+/)[0] || "Hi";
  return `${first}, aapko kaisa collab partner chahiye? 🤝

Bas chuno, collab partner hum dhund ke denge:
www.peerpop.in/collabs/new

– Team Peerpop
Ek reel. Do audience.`;
}

/** The first chat (welcome) when the collab ask follows it: short, Hinglish, no to-do list (chat 2 has that). */
export const WELCOME_HI = `Hi {name}! 👋 Peerpop mein aapka swagat hai.

Yahan apne jaise creators ke saath collab karo, aur saath mein grow karo.

– Team Peerpop
Ek reel. Do audience.`;
