/**
 * Where a brand-new member goes after joining: Home's welcome, or straight back to the page they
 * came from (a project link, for example). `joined=1` lets the Meta pixel count the sign-up there too.
 */
export function afterJoinPath(next: string) {
  if (next === "/home" || next.startsWith("/home?")) return "/home?welcome=1";
  return `${next}${next.includes("?") ? "&" : "?"}joined=1`;
}
