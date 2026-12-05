// The second chat a new member gets from the Peerpop account, right after the welcome:
// "what kind of collab partner do you need?" Pure, so it can be tested and previewed on Admin.

const GAP_HI: Record<string, string> = { Photo: "Photo", City: "City", Niche: "Niche", Followers: "Followers" };

export function collabAskText(name: string | null, gaps: readonly string[]): string {
  const first = name?.trim().split(/\s+/)[0] || "Hi";
  if (gaps.length === 0)
    return `${first}, aapko kaisa collab partner chahiye? 🤝

Bas tick karo, 30 second mein aapka collab post ho jayega:
www.peerpop.in/collabs/new

– Team Peerpop
Ek reel. Do audience.`;
  return `${first}, aapko kaisa collab partner chahiye? 🤝

Pehle profile complete karo, partner pehle aapki profile dekhte hain. Bas yeh add karo:
${gaps.map((g) => `• ${GAP_HI[g] ?? g}`).join("\n")}
www.peerpop.in/settings/profile

Phir tick karke collab post karo:
www.peerpop.in/collabs/new

– Team Peerpop
Ek reel. Do audience.`;
}

/** The first chat (welcome) when the collab ask follows it: short, Hinglish, no to-do list (chat 2 has that). */
export const WELCOME_HI = `Hi {name}! 👋 Peerpop mein aapka swagat hai.

Yahan apne jaise creators ke saath collab karo, aur saath mein grow karo.

– Team Peerpop
Ek reel. Do audience.`;
