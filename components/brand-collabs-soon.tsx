import { BriefcaseBusiness } from "lucide-react";

/** Brand Collabs for creators, before brands can post: one card that says what's coming. */
export function BrandCollabsSoon({ heading = "h2" }: { heading?: "h1" | "h2" }) {
  const Title = heading;
  return (
    <section className="card p-5 sm:p-6">
      <Title className={heading === "h1" ? "page-title" : "text-lg font-semibold"}>Brand Collaborations</Title>
      <p className="mt-1 text-sm text-muted">Discover paid and barter opportunities from brands.</p>
      <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl bg-ink px-5 py-8 text-center text-white">
        <span className="mb-1 flex h-12 w-12 items-center justify-center rounded-full bg-brand text-ink" aria-hidden>
          <BriefcaseBusiness size={22} />
        </span>
        <p className="text-base font-semibold">Brand opportunities coming soon</p>
        <p className="text-sm text-white/75">New opportunities will appear here.</p>
      </div>
    </section>
  );
}
