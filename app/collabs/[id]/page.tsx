import type { Metadata } from "next";
import { Calendar, Check, CheckCircle2, Clock, Languages, MapPin, MonitorPlay, Ruler, UserRound, MessageCircle, Trash2, Users, type LucideIcon } from "lucide-react";
import { CopyLinkButton } from "@/components/copy-link-button";
import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { ConfirmForm } from "@/components/confirm-form";
import { shootLabel } from "@/components/collab-card";
import { CollabTypeTag, collabFacts } from "@/components/collab-facts";
import { ContactBox } from "@/components/contact-box";
import { InterestForm } from "@/components/interest-form";
import { secondaryButton } from "@/components/ui";
import { updatedLabel } from "@/components/youtube-stats";
import { CITIES, LANGUAGES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { getCollabGaps } from "@/lib/collabs/ready";
import { getCollab, getInterests, getMyInterest, getOpenCollabsBy, isOpen, listCollabs } from "@/lib/collabs/data";
import { AppShell, loadViewer } from "@/components/app-shell";
import { CollabsRail } from "@/components/rail";
import { getContactFor } from "@/lib/connections/data";
import { createClient } from "@/lib/supabase/server";
import { acceptInterest, closeCollab, declineInterest, deleteCollab, extendCollab, withdrawInterest } from "../actions";
import { canExtend, closesLabel } from "@/lib/collabs/open-days";
import { getSessionUser } from "@/lib/supabase/session";
import { CollabSkeleton } from "@/components/skeleton";

export const metadata: Metadata = { title: "Project · Peerpop" };

function currentTime() {
  return Date.now();
}

export default function CollabPage({ params }: PageProps<"/collabs/[id]">) {
  return (
    <main className="page">
      <Suspense fallback={<CollabSkeleton />}>
        <CollabDetail params={params} />
      </Suspense>
    </main>
  );
}

async function CollabDetail({ params }: Pick<PageProps<"/collabs/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);
  const collab = await getCollab(supabase, id);
  if (!collab) notFound();
  const author = collab.author!;
  const isAuthor = user?.id === collab.author_id;
  const now = currentTime();
  const open = isOpen(collab, now);
  const shoot = shootLabel(collab.shoot_date);

  const structured = !!collab.collab_type;
  const ICONS: Record<string, LucideIcon> = { Platform: MonitorPlay, Followers: Ruler, Gender: UserRound, Needs: Users, City: MapPin, When: Clock };
  const facts: [LucideIcon, string, string][] = structured
    ? collabFacts(collab).map(([k, v]) => [ICONS[k] ?? Check, k, v])
    : [
        [MapPin, "Where", collab.city_slug ? labelFor(CITIES, collab.city_slug) : "Anywhere / online"],
        [Calendar, "Shoot date", shoot ?? "Flexible"],
        [Languages, "Language", collab.languages.length ? collab.languages.map((l) => labelFor(LANGUAGES, l)).join(", ") : "Any"],
      ];

  const nowIso = new Date(now).toISOString();
  const [{ shell, brand }, more, { collabs: latest }] = user
    ? await Promise.all([
        loadViewer(supabase, user),
        getOpenCollabsBy(supabase, collab.author_id, nowIso),
        listCollabs(supabase, { city: null, niche: null, role: null }, 0, nowIso),
      ])
    : [{ shell: null, brand: null }, [], { collabs: [] }];
  const fromAuthor = more.filter((c) => c.id !== collab.id).slice(0, 3);
  const others = latest.filter((c) => c.id !== collab.id && c.author_id !== collab.author_id).slice(0, 4);
  const right = (
    <>
      {fromAuthor.length > 0 && <CollabsRail collabs={fromAuthor} title={`More from ${author.display_name.split(" ")[0]}`} />}
      <CollabsRail collabs={others} title="Other open projects" />
    </>
  );

  return (
    <AppShell shell={shell} brand={brand} right={right}>
      <BackLink href="/collabs">All projects</BackLink>
      <article className="card flex flex-col gap-6 p-5 sm:p-7">
        <div className="flex flex-col gap-3">
          <p className={`flex items-center gap-1.5 text-sm font-semibold ${open ? "text-success" : "text-muted"}`}>
            <span className={`h-2 w-2 rounded-full ${open ? "bg-success" : "bg-field"}`} aria-hidden />
            {open ? "Open project" : "Closed"}
            {open && closesLabel(collab.closes_at, now) && <span className="font-normal text-muted">· {closesLabel(collab.closes_at, now)}</span>}
          </p>
          <CollabTypeTag type={collab.collab_type} className="text-sm" />
          <h1 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{collab.title}</h1>
          <div className="flex items-center gap-3">
            <Link href={`/creators/${author.handle}`} className="shrink-0">
              <Avatar path={author.photo_path} name={author.display_name} size={40} />
            </Link>
            <p className="min-w-0 flex-1 text-sm">
              <Link href={`/creators/${author.handle}`} className="font-semibold hover:underline">
                {author.display_name}
              </Link>
              <span className="block text-muted">Posted {updatedLabel(collab.created_at, now)}</span>
            </p>
            <CopyLinkButton />
          </div>
        </div>

        {structured ? (
          collab.description && <p className="text-lg leading-relaxed text-ink/90 italic">“{collab.description}”</p>
        ) : (
          <p className="leading-relaxed whitespace-pre-wrap text-ink/90">{collab.description}</p>
        )}

        {collab.niches.length > 0 && (
          <div className={`flex flex-wrap gap-1.5 ${structured && !collab.description ? "" : "-mt-3"}`}>
            {collab.niches.map((n) => (
              <span key={n} className="chip h-7 px-3 text-sm">
                {labelFor(NICHES, n)}
              </span>
            ))}
          </div>
        )}

        {!structured && collab.roles_needed.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Users size={16} className="text-muted" /> Looking for
            </h2>
            <div className="flex flex-wrap gap-2">
              {collab.roles_needed.map((r) => (
                <span key={r} className="chip-strong">
                  {labelFor(SKILLS, r)}
                </span>
              ))}
            </div>
          </div>
        )}

        <dl className={`grid gap-4 border-t border-line pt-5 ${structured ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
          {facts.map(([Icon, k, v]) => (
            <div key={k} className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sunken text-ink">
                <Icon size={16} />
              </span>
              <div className="min-w-0">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="text-sm font-semibold">{v}</dd>
              </div>
            </div>
          ))}
        </dl>

      </article>

      {isAuthor ? (
        <AuthorPanel postId={collab.id} open={open} now={now} extend={canExtend(collab, now)} />
      ) : !user ? (
        <Link href={`/signup?next=${encodeURIComponent(`/collabs/${collab.id}`)}`} className="btn-primary btn-lg self-start">
          Join Peerpop to show interest
        </Link>
      ) : brand ? (
        <p className="rounded-2xl bg-sunken px-4 py-3 text-sm text-muted">
          This is a project between creators. To find creators for your {brand.org.org_type === "agency" ? "agency" : "brand"},{" "}
          <Link href="/brand/new" className="font-semibold text-ink underline">
            post a brand deal
          </Link>
          .
        </p>
      ) : (
        <VisitorPanel postId={collab.id} me={user.id} authorId={author.user_id} authorName={author.display_name} authorHandle={author.handle} open={open} />
      )}
    </AppShell>
  );
}

async function VisitorPanel({
  postId,
  me,
  authorId,
  authorName,
  authorHandle,
  open,
}: {
  postId: string;
  me: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  open: boolean;
}) {
  const supabase = await createClient();
  const [mine, missing] = await Promise.all([getMyInterest(supabase, postId, me), getCollabGaps(supabase, me)]);
  const contact = mine?.status === "accepted" ? await getContactFor(supabase, authorId) : null;

  if (mine) {
    return (
      <section className="card flex flex-col gap-3 p-5 sm:p-6">
        {mine.status === "pending" && (
          <>
            <p>You&apos;re interested. {authorName} will see your note and can accept you.</p>
            <form action={withdrawInterest}>
              <input type="hidden" name="id" value={mine.id} />
              <button className={secondaryButton}>Withdraw</button>
            </form>
          </>
        )}
        {mine.status === "accepted" && (
          <>
            <p className="flex items-center gap-2 font-semibold"><CheckCircle2 size={18} className="shrink-0 text-success" /> {authorName} accepted you for this collab.</p>
            <Link href={`/messages/${authorHandle}`} className="btn-primary btn-sm self-start">
              Open chat with {authorName.split(" ")[0]}
            </Link>
            {contact ? (
              <ContactBox name={authorName} contact={contact} inset />
            ) : (
              <p className="text-sm text-muted">They haven&apos;t added contact details yet. Check their profile for links.</p>
            )}
          </>
        )}
        {mine.status === "declined" && <p className="text-muted">{authorName} went with someone else this time.</p>}
      </section>
    );
  }
  if (!open) return <p className="card p-5 text-muted">This project is closed.</p>;
  return (
    <section className="card flex flex-col gap-3 p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Want in?</h2>
      <p className="-mt-2 text-sm text-muted">{authorName} will see your note and can accept you. Then you both get each other&apos;s contacts.</p>
      <InterestForm postId={postId} missing={missing} />
    </section>
  );
}

async function AuthorPanel({ postId, open, now, extend }: { postId: string; open: boolean; now: number; extend: boolean }) {
  const supabase = await createClient();
  const interests = await getInterests(supabase, postId);
  const accepted = interests.filter((i) => i.status === "accepted");
  const contacts = new Map(
    await Promise.all(accepted.map(async (i) => [i.user_id, await getContactFor(supabase, i.user_id)] as const)),
  );

  // What needs you first: people waiting for a reply, then who you accepted, then the rest.
  const groups = [
    ["Waiting for your reply", interests.filter((i) => i.status === "pending")],
    ["Accepted", accepted],
    ["Declined", interests.filter((i) => i.status === "declined")],
  ] as const;

  return (
    <section className="card flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">
          Interested creators <span className="text-muted tabular-nums">{interests.length}</span>
        </h2>
        {extend && (
          <form action={extendCollab}>
            <input type="hidden" name="id" value={postId} />
            <button className="btn-primary btn-sm">Keep open 14 more days</button>
          </form>
        )}
        {open && (
          <form action={closeCollab}>
            <input type="hidden" name="id" value={postId} />
            <button className="btn-secondary btn-sm">Close project</button>
          </form>
        )}
        <ConfirmForm action={deleteCollab} message="Delete this collab? Everyone who replied will lose it too. This can't be undone.">
          <input type="hidden" name="id" value={postId} />
          <button className="btn-danger btn-sm">
            <Trash2 size={14} /> Delete
          </button>
        </ConfirmForm>
      </div>
      {interests.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-xl bg-sunken px-4 py-8 text-center text-sm text-muted">
          <p className="font-semibold text-ink">Nobody yet</p>
          <p>Share the link with creators you know. Their replies show up here.</p>
          <CopyLinkButton className="btn-primary btn-sm mt-1" />
        </div>
      )}
      {groups
        .filter(([, list]) => list.length > 0)
        .map(([title, list]) => (
          <div key={title} className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">
              {title} · {list.length}
            </h3>
            <ul className="flex flex-col gap-3">
              {list.map((i) => {
                const p = i.person!;
                const contact = contacts.get(i.user_id);
                return (
                  <li key={i.id} className={`flex flex-col gap-3 rounded-xl border border-line p-4 ${i.status === "declined" ? "opacity-70" : ""}`}>
                    <div className="flex flex-wrap items-center gap-3">
                      <Link href={`/creators/${p.handle}`} className="shrink-0">
                        <Avatar path={p.photo_path} name={p.display_name} size={40} />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link href={`/creators/${p.handle}`} className="font-semibold hover:underline">
                          {p.display_name}
                        </Link>
                        <p className="text-xs text-muted">Replied {updatedLabel(i.created_at, now)}</p>
                      </div>
                      {i.status === "pending" ? (
                        <div className="flex gap-2">
                          <form action={declineInterest}>
                            <input type="hidden" name="id" value={i.id} />
                            <button className="btn-secondary btn-sm">Decline</button>
                          </form>
                          <form action={acceptInterest}>
                            <input type="hidden" name="id" value={i.id} />
                            <input type="hidden" name="chat" value={p.handle} />
                            <button className="btn-primary btn-sm">
                              <Check size={14} /> Accept
                            </button>
                          </form>
                        </div>
                      ) : i.status === "accepted" ? (
                        <Link href={`/messages/${p.handle}`} className="btn-secondary btn-sm">
                          <MessageCircle size={14} /> Chat
                        </Link>
                      ) : null}
                    </div>
                    {i.message && (
                      <blockquote className="border-l-2 border-brand pl-3 text-sm leading-relaxed text-ink/90">{i.message}</blockquote>
                    )}
                    {contact && <ContactBox name={p.display_name} contact={contact} inset />}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
    </section>
  );
}
