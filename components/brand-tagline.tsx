/** Peerpop's official tagline. Keep the exact wording, capitals and full stops. */
export const TAGLINE = ["Celebrating Creativity.", "Connecting Creators."] as const;

/** The tagline on two lines (one line when `inline`), in small, quiet type. */
export function BrandTagline({ className = "", inline = false }: { className?: string; inline?: boolean }) {
  return (
    <p className={`text-[13px] leading-snug font-medium tracking-[0.01em] text-muted ${className}`}>
      {TAGLINE[0]}
      {inline ? " " : <br />}
      {TAGLINE[1]}
    </p>
  );
}
