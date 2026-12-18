import { CopyTextButton } from "@/components/copy-text-button";
import { ShareLinkButton } from "@/components/share-link-button";
import { FOOTER, editionLabel, paragraphs, parseExamples, type FullIdea } from "@/lib/creative-ideas/rules";

function lines(text: string) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean);
}

export function publishedDate(at: string | null) {
  return at ? new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : "Not published yet";
}

/** The complete idea, laid out like a short magazine page. Shared by the member page and the admin preview. */
export function CreativeIdeaArticle({ idea, preview = false }: { idea: FullIdea; preview?: boolean }) {
  const examples = parseExamples(idea.examples);
  const tags = idea.hashtags.join(" ");
  return (
    <article className="card overflow-hidden">
      <header className="bg-ink px-5 pt-6 pb-7 text-white sm:px-8 sm:pt-8">
        <p className="text-xs font-extrabold tracking-[0.16em] text-brand">✦ CREATIVE IDEAS {editionLabel(idea.edition)}</p>
        <p className="mt-1 text-xs text-white/50">{publishedDate(idea.published_at)}</p>
        <h1 className="mt-4 text-[28px] leading-tight font-bold tracking-tight sm:text-4xl">{idea.title}</h1>
        {idea.intro && (
          <div className="mt-4 flex flex-col gap-0.5 text-lg leading-snug text-white/80">
            {lines(idea.intro).map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>
        )}
      </header>

      <div className="flex flex-col gap-7 px-5 py-7 sm:px-8">
        {examples.length > 0 && (
          <section>
            <h2 className="text-base font-bold">Here&apos;s how you can turn it into a reel:</h2>
            <ul className="mt-3 flex flex-col divide-y divide-line rounded-2xl border border-line">
              {examples.map((ex, i) => (
                <li key={i} className="px-4 py-3 text-[15px] leading-relaxed">
                  {ex.label && <span className="font-semibold">{ex.label}: </span>}
                  <span className="text-ink/80">{ex.text}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {idea.how_to && paragraphs(idea.how_to).map((p, i) => (
          <p key={i} className="text-[15px] leading-relaxed text-ink/80">
            {p}
          </p>
        ))}

        {idea.end_with && (
          <section>
            <h2 className="text-base font-bold">End your reel with:</h2>
            <blockquote className="mt-3 rounded-2xl bg-ink px-5 py-4 text-lg leading-snug font-semibold text-brand">
              {lines(idea.end_with).map((l, i) => (
                <p key={i}>{l}</p>
              ))}
            </blockquote>
          </section>
        )}

        {idea.call_to_action && <p className="text-lg leading-snug font-semibold">{idea.call_to_action}</p>}

        {idea.hashtags.length > 0 && (
          <section className="flex flex-col gap-3">
            <p className="text-sm text-muted">Use these hashtags:</p>
            <div className="flex flex-wrap items-center gap-2">
              {idea.hashtags.map((t) => (
                <span key={t} className="chip-strong">
                  {t}
                </span>
              ))}
              <CopyTextButton text={tags} label="Copy hashtags" />
            </div>
          </section>
        )}

        <footer className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-6">
          <div>
            <p className="text-[15px]">Let&apos;s see where this idea goes.</p>
            <p className="mt-3 font-bold">Peerpop</p>
            <p className="text-sm text-muted">{FOOTER}</p>
          </div>
          {!preview && <ShareLinkButton path={`/creative-ideas/${idea.edition}?from=share`} title={`Creative Ideas ${editionLabel(idea.edition)}: ${idea.title}`} className="btn-secondary btn-sm" />}
        </footer>
      </div>
    </article>
  );
}
