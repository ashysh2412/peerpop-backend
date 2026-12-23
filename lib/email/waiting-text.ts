/** Words of the weekly "creators are waiting for your reply" email (lib/email/waiting-weekly.ts). */
export function waitingEmailText(connects: number, imIn: number) {
  const total = connects + imIn;
  const creators = (n: number) => (n === 1 ? "1 creator" : `${n} creators`);
  const parts = [
    connects > 0 && `${creators(connects)} ${connects === 1 ? "wants" : "want"} to connect with you`,
    imIn > 0 && `${creators(imIn)} said "I'm in" to your project`,
  ].filter((p): p is string => !!p);
  return {
    subject: `${creators(total)} ${total === 1 ? "is" : "are"} waiting for your reply on Peerpop`,
    lead: `${parts.join(" and ")}. ${total === 1 ? "They are" : "They are all"} waiting for your answer.`,
    note: "Accept to start chatting, or decline so they can find another partner. It takes one tap.",
  };
}
