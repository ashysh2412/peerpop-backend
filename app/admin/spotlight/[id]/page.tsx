import type { Metadata } from "next";
import { BadgeCheck, ExternalLink, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { BackLink } from "@/components/back-link";
import { CardsSkeleton } from "@/components/skeleton";
import { SpotlightPost } from "@/components/spotlight-post";
import { isConfirmedAdmin } from "@/lib/admin/access";
import { getShortlist } from "@/lib/admin/shortlist";
import { createAdminClient } from "@/lib/supabase/admin";
import { CITIES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { spotlightEmail } from "@/lib/email/spotlight";
import { requireUser } from "@/lib/profile/data";
import { canPublishHere, getAwards, getCandidates, getEvent, getEventStats, searchCreators } from "@/lib/spotlight/admin";
import { AUDIENCE_WORD, PLATFORM_LABEL, editionLabel, firstName, shortCount, spotlightDate } from "@/lib/spotlight/rules";
import { addCreator, emailMeTest, fillCounts, publishSpotlight, removeCreator, retryEmails, saveCount, saveFeature, setRevoked, unpublishSpotlight, unschedule, updateSpotlight } from "../actions";

export const metadata: Metadata = { title: "Spotlight · Admin · Peerpop", robots: { index: false } };
// Publishing sends a few emails one by one.
export const maxDuration = 60;

function currentTime() {
  return Date.now();
}

export default function SpotlightEventPage(props: PageProps<"/admin/spotlight/[id]">) {
  return (
    <main className="page flex max-w-3xl flex-col gap-6">
      <Suspense fallback={<CardsSkeleton />}>
        <SpotlightEvent {...props} />
      </Suspense>
    </main>
  );
}

const EMAIL: Record<string, string> = { pending: "Email waiting", sending: "Email sending", sent: "Email sent", failed: "Email failed", skipped: "Emails off / no address" };

function num(v: string | string[] | undefined) {
  const n = Number(typeof v === "string" ? v.replace(/[,\s]/g, "") : NaN);
  return Number.isFinite(n) && n > 0 ? n : null;
}

async function SpotlightEvent({ params, searchParams }: PageProps<"/admin/spotlight/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser(`/admin/spotlight/${id}`);
  if (!(await isConfirmedAdmin(supabase))) notFound();
  const sp = await searchParams;
  const e = /^[0-9a-f-]{36}$/i.test(id) ? await getEvent(id) : null;
  if (!e) notFound();
  const now = currentTime();
  const awards = await getAwards(id);
  const active = awards.filter((a) => a.status === "active");
  const published = e.status === "published";
  const niche = typeof sp.niche === "string" && sp.niche ? sp.niche : null;
  const sort = sp.sort === "asc" ? "asc" : "desc";
  const min = num(sp.min);
  const max = num(sp.max);
  const picked = new Set(awards.map((a) => a.user_id));
  // Which platform to search right now. One Spotlight can mix Instagram and YouTube creators.
  const isEdition = e.kind === "edition";
  const finder = sp.p === "youtube" ? "youtube" : sp.p === "instagram" ? "instagram" : (e.platform ?? "instagram");
  const candidates = published || isEdition ? [] : (await getCandidates(finder, { niche, min, max, sort }, now)).filter((c) => !picked.has(c.user_id));
  // Weekly editions: search by name or skill, with no follower counts.
  const q = typeof sp.q === "string" ? sp.q : "";
  const skill = typeof sp.skill === "string" && sp.skill ? sp.skill : null;
  const found = published || !isEdition ? [] : (await searchCreators(q, skill, now)).filter((c) => !picked.has(c.user_id));
  // Creators starred in Admin → Shortlist, ready to add with one tap.
  const shortlist = published || !isEdition ? null : await getShortlist(createAdminClient());
  const starred = shortlist?.size
    ? (await searchCreators("", null, now, undefined, [...shortlist.keys()])).filter((c) => !picked.has(c.user_id)).map((c) => ({ ...c, note: shortlist.get(c.user_id)?.note ?? "" }))
    : [];
  const stats = published ? await getEventStats(e, awards) : null;
  const live = canPublishHere();
  const word = AUDIENCE_WORD[finder];
  const sample = active[0];
  const email = spotlightEmail({ name: sample ? firstName(sample.display_name) : "Creator", category: e.category, url: "#" });
  const today = new Date(now + 5.5 * 3600000).toISOString().slice(0, 10);

  return (
    <>
      <div>
        <BackLink href="/admin/spotlight">Peerpop Spotlight</BackLink>
        <h1 className="page-title">{e.edition ? `Edition ${editionLabel(e.edition)} · ${isEdition ? e.category : e.title}` : e.title}</h1>
        <p className="mt-1 text-sm text-muted">
          {e.category} ·{" "}
          {published
            ? `Published ${spotlightDate(e.published_at)}`
            : e.status === "scheduled"
              ? `Scheduled for ${new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(e.publish_at!))}`
              : "Draft (members can't see it)"}
        </p>
      </div>
      {typeof sp.msg === "string" && <p className="rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium">{sp.msg}</p>}

      {stats && (
        <section className="card flex flex-col gap-3 p-5">
          <h2 className="font-semibold">How it&apos;s doing</h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                ...(isEdition
                  ? ([
                      ["Spotlight page visits", stats.pageViews],
                    ] as const)
                  : []),
                ["Members who saw the post", stats.views],
                ["Likes", stats.likes],
                ["Comments", stats.comments],
                [isEdition ? "Profile visits from Spotlight" : "Profile visits from the post", stats.profileVisits],
                ["Story cards saved/shared", stats.cardDownloads],
                ["Email clicks", stats.emailClicks],
                ["New connections to featured", stats.newConnections],
                [`Featured who came back (of ${stats.featured})`, stats.cameBack],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-xl bg-sunken p-3">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="text-xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-2">
            {isEdition && e.edition && (
              <Link href={`/spotlight/edition/${e.edition}`} className="btn-secondary btn-sm">
                Open the Spotlight page
              </Link>
            )}
            {e.post_id && (
              <Link href={`/posts/${e.post_id}`} className="btn-secondary btn-sm">
                Open the post
              </Link>
            )}
            {awards.some((a) => a.email_status === "failed") && (
              <form action={retryEmails}>
                <input type="hidden" name="id" value={e.id} />
                <button className="btn-secondary btn-sm">Send failed emails again</button>
              </form>
            )}
          </div>
        </section>
      )}

      <form action={updateSpotlight} className="card flex flex-col gap-3 p-5">
        <h2 className="font-semibold">Details</h2>
        <input type="hidden" name="id" value={e.id} />
        {isEdition ? (
          <>
            <input type="hidden" name="title" value={e.title} />
            <div className="flex flex-wrap gap-4">
              <label className="flex flex-col gap-1 text-sm">
                Edition
                <input name="edition" type="number" min={1} max={9999} defaultValue={e.edition ?? ""} className="input w-28" />
              </label>
              <label className="flex flex-1 flex-col gap-1 text-sm">
                Theme (optional)
                <input name="category" maxLength={80} defaultValue={e.category === "Creators" ? "" : e.category} placeholder="Leave empty for mixed creators" className="input" />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-sm">
              Tagline
              <input name="tagline" maxLength={160} defaultValue={e.tagline} className="input" />
            </label>
          </>
        ) : (
          <>
            <label className="flex flex-col gap-1 text-sm">
              Title
              <input name="title" required maxLength={120} defaultValue={e.title} className="input" />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Category
              <input name="category" required maxLength={80} defaultValue={e.category} className="input" />
            </label>
          </>
        )}
        <label className="flex flex-col gap-1 text-sm">
          Description
          <textarea name="description" maxLength={600} rows={isEdition ? 3 : 2} defaultValue={e.description} className="textarea" />
        </label>
        {isEdition && (
          <>
            <label className="flex flex-col gap-1 text-sm">
              Bell for the featured creators
              <textarea name="bell_featured" maxLength={300} rows={2} defaultValue={e.bell_featured ?? ""} className="textarea" />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Bell for everyone else
              <textarea name="bell_everyone" maxLength={300} rows={2} defaultValue={e.bell_everyone ?? ""} className="textarea" />
            </label>
          </>
        )}
        <div className="flex flex-wrap gap-4">
          <label className="flex flex-col gap-1 text-sm">
            How many creators
            <input name="target_count" type="number" min={1} max={20} defaultValue={e.target_count} className="input w-28" />
          </label>
        </div>
        <button className="btn-secondary btn-sm self-start">Save details</button>
      </form>

      <section className="card flex flex-col gap-3 p-5">
        <h2 className="font-semibold">
          Picked creators{" "}
          <span className="font-normal text-muted">
            ({active.length} of {e.target_count})
          </span>
        </h2>
        {awards.length === 0 && <p className="text-sm text-muted">Nobody yet. Add creators from the list below.</p>}
        {isEdition && !published && awards.some((a) => a.follower_count === null) && (
          <form action={fillCounts}>
            <input type="hidden" name="id" value={e.id} />
            <button className="btn-primary btn-sm">Fill follower counts from their profiles</button>
          </form>
        )}
        <ul className="flex flex-col divide-y divide-line">
          {awards.map((a) => {
            if (isEdition) {
              return (
                <li key={a.id} className={`flex flex-col gap-3 py-4 ${a.status === "revoked" ? "opacity-50" : ""}`}>
                  <div className="flex items-center gap-3">
                    <Avatar path={a.photo_path} name={a.display_name} size={48} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/creators/${a.handle}`} target="_blank" className="font-semibold hover:underline">
                        {a.display_name}
                      </Link>
                      <p className="text-xs text-muted">
                        {a.skills.slice(0, 3).map((k) => labelFor(SKILLS, k)).join(", ") || "No skills listed"}
                        {published ? ` · ${EMAIL[a.email_status]}` : ""}
                        {a.status === "revoked" ? " · Revoked" : ""}
                      </p>
                      {!a.photo_path && <p className="text-xs text-danger">No profile photo: the page shows their first letter.</p>}
                    </div>
                    {published ? (
                      <form action={setRevoked}>
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="award_id" value={a.id} />
                        <input type="hidden" name="revoke" value={a.status === "active" ? "1" : "0"} />
                        <button className="btn-ghost btn-sm">{a.status === "active" ? "Revoke" : "Restore"}</button>
                      </form>
                    ) : (
                      <form action={removeCreator}>
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="award_id" value={a.id} />
                        <button className="btn-ghost btn-sm">Remove</button>
                      </form>
                    )}
                  </div>
                  <form action={saveCount} className="flex flex-wrap items-end gap-2 text-sm">
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="award_id" value={a.id} />
                    <label className="flex flex-col gap-1">
                      Platform
                      <select name="platform" defaultValue={a.platform ?? "instagram"} className="input h-9">
                        <option value="instagram">Instagram</option>
                        <option value="youtube">YouTube</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      Followers today
                      <input name="followers" inputMode="numeric" defaultValue={a.follower_count ?? ""} placeholder="e.g. 12000" className="input h-9 w-32" />
                    </label>
                    <button className="btn-secondary btn-sm h-9">Save count</button>
                  </form>
                  <form action={saveFeature} className="flex flex-col gap-2 text-sm">
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="award_id" value={a.id} />
                    <input type="hidden" name="intro" value={a.intro ?? ""} />
                    <input type="hidden" name="video_id" value={a.video_id ?? ""} />
                    <label className="flex flex-col gap-1">
                      Their category (under their name; empty = their niche)
                      <input name="specialisation" maxLength={60} defaultValue={a.specialisation ?? ""} placeholder="Video Editor" className="input h-9" />
                    </label>
                    <button className="btn-secondary btn-sm self-start">Save</button>
                  </form>
                </li>
              );
            }
            return (
              <li key={a.id} className={`flex flex-wrap items-center gap-3 py-3 ${a.status === "revoked" ? "opacity-50" : ""}`}>
                <Avatar path={a.photo_path} name={a.display_name} size={40} />
                <div className="min-w-0 flex-1">
                  <Link href={`/creators/${a.handle}`} className="font-semibold hover:underline">
                    {a.display_name}
                  </Link>
                  <p className="text-xs text-muted">
                    {a.platform ? PLATFORM_LABEL[a.platform] : "No platform"} · {a.niches[0] ? labelFor(NICHES, a.niches[0]) : "No niche"}
                    {a.count_source === "verified" ? " · Verified by YouTube" : " · You check this count"}
                    {published ? ` · ${EMAIL[a.email_status]}` : ""}
                    {a.status === "revoked" ? " · Revoked" : ""}
                  </p>
                  {!a.photo_path && <p className="text-xs text-danger">No profile photo: the post and card show their first letter.</p>}
                </div>
                <form action={saveCount} className="flex items-center gap-1.5">
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="award_id" value={a.id} />
                  <input
                    name="followers"
                    inputMode="numeric"
                    defaultValue={a.follower_count ?? ""}
                    placeholder={AUDIENCE_WORD[a.platform ?? "instagram"]}
                    aria-label={`${a.display_name}'s ${AUDIENCE_WORD[a.platform ?? "instagram"]} today`}
                    className="input h-9 w-28"
                  />
                  <button className="btn-ghost btn-sm">Save</button>
                </form>
                {published ? (
                  <form action={setRevoked}>
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="award_id" value={a.id} />
                    <input type="hidden" name="revoke" value={a.status === "active" ? "1" : "0"} />
                    <button className="btn-ghost btn-sm">{a.status === "active" ? "Revoke" : "Restore"}</button>
                  </form>
                ) : (
                  <form action={removeCreator}>
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="award_id" value={a.id} />
                    <button className="btn-ghost btn-sm">Remove</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
        {!published && active.some((a) => a.platform === "instagram" && a.count_source !== "verified") && (
          <p className="text-xs text-muted">Instagram counts are what each creator typed. Open their Instagram, check today&apos;s number, and save it here.</p>
        )}
      </section>

      {!published && isEdition && (
        <section className="card flex flex-col gap-3 p-5">
          <h2 className="font-semibold">Find creators</h2>
          {starred.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold">From your Shortlist</p>
              <ul className="flex flex-col divide-y divide-line">
                {starred.map((c) => (
                  <li key={c.user_id} className="flex flex-wrap items-center gap-3 py-2.5">
                    <Avatar path={c.photo_path} name={c.display_name} size={36} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/creators/${c.handle}`} target="_blank" className="font-medium hover:underline">
                        {c.display_name}
                      </Link>
                      <p className="text-xs text-muted">
                        @{c.handle}
                        {c.city_slug ? ` · ${labelFor(CITIES, c.city_slug)}` : ""}
                        {c.note ? ` · ${c.note}` : ""}
                      </p>
                    </div>
                    <form action={addCreator} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={e.id} />
                      <input type="hidden" name="user_id" value={c.user_id} />
                      {c.recent_days !== null && <input type="hidden" name="override" value="1" />}
                      <button className="btn-primary btn-sm">{c.recent_days !== null ? `Add anyway (in Spotlight ${c.recent_days}d ago)` : "Add"}</button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <form className="flex flex-wrap items-end gap-2 text-sm">
            <label className="flex flex-1 flex-col gap-1">
              Name or profile link
              <input name="q" defaultValue={q} placeholder="e.g. sachintade" className="input h-9" />
            </label>
            <label className="flex flex-col gap-1">
              Skill
              <select name="skill" defaultValue={skill ?? ""} className="input h-9">
                <option value="">Any</option>
                {SKILLS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn-secondary btn-sm h-9">Search</button>
          </form>
          {!q && !skill ? (
            <p className="text-sm text-muted">Search by name, or pick a skill to see everyone with it.</p>
          ) : found.length === 0 ? (
            <p className="text-sm text-muted">No creators match.</p>
          ) : (
            <ul className="flex max-h-[520px] flex-col divide-y divide-line overflow-y-auto">
              {found.map((c) => (
                <li key={c.user_id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <Avatar path={c.photo_path} name={c.display_name} size={36} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/creators/${c.handle}`} target="_blank" className="font-medium hover:underline">
                      {c.display_name}
                    </Link>
                    <p className="text-xs text-muted">
                      @{c.handle}
                      {c.city_slug ? ` · ${labelFor(CITIES, c.city_slug)}` : ""} · {c.skills.slice(0, 3).map((k) => labelFor(SKILLS, k)).join(", ") || "No skills"} ·{" "}
                      {c.videos === 0 ? "no videos" : c.videos === 1 ? "1 video" : `${c.videos} videos`}
                    </p>
                  </div>
                  <form action={addCreator} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="user_id" value={c.user_id} />
                    {c.recent_days !== null && (
                      <>
                        <span className="flex items-center gap-1 rounded-lg bg-brand-soft px-2 py-1 text-xs">
                          <TriangleAlert size={12} /> In Spotlight {c.recent_days} days ago
                        </span>
                        <input type="hidden" name="override" value="1" />
                      </>
                    )}
                    <button className={c.recent_days !== null ? "btn-ghost btn-sm" : "btn-secondary btn-sm"}>{c.recent_days !== null ? "Add anyway" : "Add"}</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {!published && !isEdition && (
        <section className="card flex flex-col gap-3 p-5">
          <h2 className="font-semibold">Find creators</h2>
          <div className="tabs self-start">
            {(["instagram", "youtube"] as const).map((pl) => (
              <Link
                key={pl}
                href={`/admin/spotlight/${e.id}?p=${pl}`}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${finder === pl ? "bg-ink text-brand" : "text-muted"}`}
              >
                {PLATFORM_LABEL[pl]}
              </Link>
            ))}
          </div>
          <form className="flex flex-wrap items-end gap-2 text-sm">
            <input type="hidden" name="p" value={finder} />
            <label className="flex flex-col gap-1">
              Niche
              <select name="niche" defaultValue={niche ?? ""} className="input h-9">
                <option value="">All</option>
                {NICHES.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Min {word}
              <input name="min" inputMode="numeric" defaultValue={min ?? ""} placeholder="e.g. 10000" className="input h-9 w-28" />
            </label>
            <label className="flex flex-col gap-1">
              Max {word}
              <input name="max" inputMode="numeric" defaultValue={max ?? ""} placeholder="any" className="input h-9 w-28" />
            </label>
            <label className="flex flex-col gap-1">
              Sort
              <select name="sort" defaultValue={sort} className="input h-9">
                <option value="desc">Most {word} first</option>
                <option value="asc">Fewest {word} first</option>
              </select>
            </label>
            <button className="btn-secondary btn-sm h-9">Filter</button>
          </form>
          {candidates.length === 0 ? (
            <p className="text-sm text-muted">No creators match.</p>
          ) : (
            <ul className="flex max-h-[520px] flex-col divide-y divide-line overflow-y-auto">
              {candidates.map((c) => (
                <li key={c.user_id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <Avatar path={c.photo_path} name={c.display_name} size={36} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/creators/${c.handle}`} target="_blank" className="font-medium hover:underline">
                      {c.display_name}
                    </Link>
                    <p className="text-xs text-muted">
                      {c.niches[0] ? labelFor(NICHES, c.niches[0]) : "No niche"}
                      {c.account_handle ? ` · ${c.account_handle}` : ""}
                    </p>
                  </div>
                  <span className="flex items-center gap-1 text-sm font-semibold">
                    {shortCount(c.followers)}
                    {c.verified ? <BadgeCheck size={14} aria-label="Verified" /> : <span className="text-xs font-normal text-muted">typed</span>}
                  </span>
                  <form action={addCreator} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="user_id" value={c.user_id} />
                    <input type="hidden" name="followers" value={c.followers} />
                    <input type="hidden" name="verified" value={c.verified ? "1" : "0"} />
                    <input type="hidden" name="platform" value={finder} />
                    {c.recent_days !== null && (
                      <>
                        <span className="flex items-center gap-1 rounded-lg bg-brand-soft px-2 py-1 text-xs">
                          <TriangleAlert size={12} /> In Spotlight {c.recent_days} days ago
                        </span>
                        <input type="hidden" name="override" value="1" />
                      </>
                    )}
                    <button className={c.recent_days !== null ? "btn-ghost btn-sm" : "btn-secondary btn-sm"}>{c.recent_days !== null ? "Add anyway" : "Add"}</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {active.length > 0 && (
        <section className="flex flex-col gap-3">
          {isEdition && (
            <>
              <h2 className="font-semibold">Preview: /spotlight page</h2>
              <Link href={`/spotlight/preview/${e.id}`} target="_blank" className="btn-primary self-start">
                Open the full page preview <ExternalLink size={15} />
              </Link>
              <p className="-mt-1 text-xs text-muted">Only you can open it. It&apos;s how /spotlight will look once published.</p>
            </>
          )}
          <h2 className="font-semibold">Preview: feed post</h2>
          <div className="card p-4">
            <SpotlightPost
              preview
              postId={null}
              me={null}
              now={now}
              block={{
                id: e.id,
                title: e.title,
                category: e.category,
                description: e.description,
                platform: e.platform,
                published_at: e.published_at ?? new Date(now).toISOString(),
                post_id: e.post_id,
                kind: e.kind,
                edition: e.edition,
                tagline: e.tagline,
                creators: active.map((a) => ({
                  award_id: a.id,
                  platform: a.platform,
                  user_id: a.user_id,
                  handle: a.handle,
                  display_name: a.display_name,
                  photo_path: a.photo_path,
                  niches: a.niches,
                  follower_count: a.follower_count,
                  count_source: a.count_source,
                  specialisation: a.specialisation,
                  intro: a.intro,
                  video_id: a.video_id,
                })),
              }}
            />
          </div>
          <h2 className="mt-2 font-semibold">Preview: congratulations email</h2>
          <p className="-mt-2 text-xs text-muted">Subject: {email.subject}</p>
          <iframe title="Email preview" srcDoc={email.html} className="h-[520px] w-full rounded-2xl border border-line bg-white" />
          <form action={emailMeTest}>
            <input type="hidden" name="id" value={e.id} />
            <button className="btn-ghost btn-sm">Email me a test (only to you)</button>
          </form>
        </section>
      )}

      {!published && active.length > 0 && (
        <section className="card flex flex-col gap-3 border-2 border-ink p-5">
          <h2 className="font-semibold">Publish</h2>
          {!live && (
            <p className="rounded-xl bg-brand-soft px-3 py-2 text-sm">
              This is a preview copy of Peerpop, so Publish is switched off here and nothing can be sent. Publish from www.peerpop.in.
            </p>
          )}
          {e.status === "scheduled" ? (
            <form action={unschedule} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="id" value={e.id} />
              <p className="text-sm">It goes out automatically at the time above.</p>
              <button className="btn-secondary btn-sm">Cancel schedule</button>
            </form>
          ) : (
            <form action={publishSpotlight} className="flex flex-col gap-3 text-sm">
              <input type="hidden" name="id" value={e.id} />
              <label className="flex items-center gap-2">
                <input type="radio" name="when" value="now" defaultChecked /> Publish now
              </label>
              <label className="flex flex-wrap items-center gap-2">
                <input type="radio" name="when" value="schedule" /> Schedule for
                <input type="date" name="date" min={today} defaultValue={today} className="input h-9 w-40" />
                <select name="slot" className="input h-9" defaultValue="morning">
                  <option value="morning">11:30 AM</option>
                  <option value="evening">7:30 PM</option>
                </select>
              </label>
              <p className="text-xs text-muted">
                On publish: {isEdition ? "the edition goes live at /spotlight and on the homepage, " : ""}a post pinned on top of every member&apos;s feed for 7 days, the badge on {active.length === 1 ? "this creator's" : `these ${active.length} creators'`}{" "}
                profiles, a bell for every member, and one email to each featured creator only.
              </p>
              <label className="flex items-start gap-2 font-medium">
                <input type="checkbox" name="confirm" value="1" required className="mt-0.5" />{" "}
                {isEdition ? "I checked the preview and want this edition to go live for all members." : "I checked each count today and want this to go live for all members."}
              </label>
              <button className="btn-primary self-start" disabled={!live}>
                Publish
              </button>
            </form>
          )}
        </section>
      )}

      {published && (
        <form action={unpublishSpotlight} className="card flex flex-col gap-3 p-5 text-sm">
          <input type="hidden" name="id" value={e.id} />
          <h2 className="font-semibold">Unpublish</h2>
          <p className="text-muted">Hides the page, the feed post and the badges from members. Nothing is deleted, and publishing again sends no new bells or emails.</p>
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" name="confirm" value="1" required /> Take this Spotlight down
          </label>
          <button className="btn-secondary btn-sm self-start">Unpublish</button>
        </form>
      )}
    </>
  );
}
