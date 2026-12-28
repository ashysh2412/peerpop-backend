import type { Metadata } from "next";
import { BadgeCheck, ChevronRight, Eye, CircleCheck, Flag, Lock, MapPin, MessageCircle, MoreHorizontal, Pencil, Plus, ShieldCheck, UserMinus, Users } from "lucide-react";
import Link from "next/link";
import { FollowersBadge } from "@/components/creator-card";
import { ProfileLink } from "@/components/profile-link";
import { CollabIcon, InstagramIcon, YouTubeIcon } from "@/components/brand-icons";
import { SocialIcons } from "@/components/social-links";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { AvatarZoom } from "@/components/avatar-zoom";
import { ContactBox } from "@/components/contact-box";
import { Dropdown } from "@/components/dropdown";
import { PostCard } from "@/components/post-card";
import { SpotlightBadge } from "@/components/spotlight-badge";
import { getAchievements } from "@/lib/spotlight/data";
import { avatarUrl } from "@/lib/profile/avatar";
import { availabilityLabels } from "@/lib/profile/availability";
import { ConnectPanel } from "@/components/connect-panel";
import { VideoEmbed } from "@/components/video-embed";
import { YouTubeStats } from "@/components/youtube-stats";
import { CITIES, LANGUAGES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { getMyCollabs, getOpenCollabsBy, isOpen } from "@/lib/collabs/data";
import { getConnection, getContactFor, getMutuals, getWaitingRequests, involvesOfficial, shareAGroup, stateFor } from "@/lib/connections/data";
import { getFeedPostsBy, getStarterSteps } from "@/lib/feed/data";
import { getInbox } from "@/lib/messages/data";
import { removeConnection } from "@/app/network/actions";
import { ConfirmForm } from "@/components/confirm-form";
import { ProfileActivity } from "@/components/profile-activity";
import { compactNumber } from "@/lib/format";
import { getAllPlatforms, getProfileByHandle, getPublicPlatforms, getVideos } from "@/lib/profile/data";
import { NO_VIEWS, PROFILE_VIEWS_VISIBLE, getVisitSummary, logProfileVisit } from "@/lib/profile/visits";
import { isAdminEmail, isConfirmedAdmin, looksLikeAdmin } from "@/lib/admin/access";
import { isShortlisted } from "@/lib/admin/shortlist";
import { ShortlistStar } from "@/components/shortlist-star";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PlatformAccount } from "@/lib/profile/types";
import { createClient } from "@/lib/supabase/server";
import { canBrandChat } from "@/lib/brand-collabs/data";
import { getOwnOrganisation } from "@/lib/org/data";
import { getSessionUser } from "@/lib/supabase/session";
import { ProfileSkeleton } from "@/components/skeleton";

export const metadata: Metadata = { title: "Creator · Peerpop" };

function currentTime() {
  return Date.now();
}

export default function CreatorPage({ params, searchParams }: PageProps<"/creators/[handle]">) {
  return (
    <main className="page">
      <Suspense fallback={<ProfileSkeleton />}>
        <Creator params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** For a brand/agency viewer: whether they can chat with this creator. Null for everyone else. */
async function brandViewer(supabase: Awaited<ReturnType<typeof createClient>>, viewer: string, creator: string) {
  if (!(await getOwnOrganisation(supabase, viewer))) return null;
  return { canChat: await canBrandChat(supabase, viewer, creator) };
}

async function Creator({ params, searchParams }: PageProps<"/creators/[handle]">) {
  const { handle } = await params;
  const { note } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);
  // Admins (and the official Peerpop account) see every profile in full: hidden, private and half-filled ones too.
  // Checked with Supabase Auth, then read with the secret key; members never get this.
  const admin = (await looksLikeAdmin(supabase, user)) && (await isConfirmedAdmin(supabase));
  const db = admin ? createAdminClient() : supabase;
  const profile = await getProfileByHandle(db, decodeURIComponent(handle));
  if (!profile) notFound();

  const now = currentTime();
  const [
    allPlatforms,
    allVideos,
    allPosts,
    collabs,
    achievements,
    shortlisted,
  ] = await Promise.all([
    admin ? getAllPlatforms(db, profile.user_id) : getPublicPlatforms(supabase, profile.user_id),
    getVideos(db, profile.user_id),
    getFeedPostsBy(supabase, user?.id ?? null, profile, 5),
    getOpenCollabsBy(supabase, profile.user_id, new Date(now).toISOString()),
    getAchievements(supabase, profile.user_id),
    admin ? isShortlisted(createAdminClient(), profile.user_id) : Promise.resolve(null),
  ]);
  const isMe = user?.id === profile.user_id;
  const [connection, mutuals, contact, official, brandChat] =
    user && !isMe
      ? await Promise.all([
          getConnection(supabase, user.id, profile.user_id),
          getMutuals(supabase, profile.user_id),
          getContactFor(supabase, profile.user_id),
          // The Peerpop account and group-mates can message without connecting.
          Promise.all([involvesOfficial(supabase, user.id, profile.user_id), shareAGroup(supabase, user.id, profile.user_id)]).then(([o, g]) => o || g),
          // "Who viewed your profile": saved once a day per visitor (the database skips private browsers and blocked pairs).
          // Admin visits (ADMIN_EMAILS) aren't counted: checking members' profiles isn't a real view.
          admin || isAdminEmail(user.email) ? Promise.resolve() : logProfileVisit(supabase, profile.user_id),
          // Brand/agency viewers: null for creators, else whether this creator said "I'm in" to them.
          brandViewer(supabase, user.id, profile.user_id),
        ]).then(([a, b, c, d, , e]) => [a, b, c, d, e] as const)
      : ([null, { total: 0, people: [] }, null, false, null] as const);
  // Your own profile also shows what's happening around you, so you never have to go looking.
  const activity =
    isMe && user
      ? await Promise.all([getWaitingRequests(supabase, user.id), getInbox(supabase), getMyCollabs(supabase, user.id), getStarterSteps(supabase, profile), PROFILE_VIEWS_VISIBLE ? getVisitSummary(supabase) : Promise.resolve(NO_VIEWS)])
      : null;

  // Private profiles hide their work from people who aren't connected, unless they applied to your collab.
  // The database decides (can_see_work), so this matches what it lets through.
  const locked =
    !admin &&
    !!profile.is_private &&
    !isMe &&
    connection?.status !== "accepted" &&
    !(await supabase.rpc("can_see_work", { owner: profile.user_id })).data;
  const platforms = locked ? [] : allPlatforms;
  // Signed out: name, photo, city, bio and numbers only. Work, posts, collabs and channels need a free account.
  const guest = !user;
  const videos = locked || guest ? [] : allVideos;
  const posts = locked || guest ? [] : allPosts;
  const city = profile.city_slug ? labelFor(CITIES, profile.city_slug) : null;
  const verified = platforms.some((p) => p.source === "verified");
  const third: [string, string] = activity
    ? ["Connections", String(activity[3].connections)]
    : mutuals.total > 0
      ? ["Mutual", String(mutuals.total)]
      : ["Platforms", String(platforms.length)];
  const stats = headlineStats(platforms, third);
  const role = profile.skills.map((s) => labelFor(SKILLS, s)).join(", ");
  const firstName = profile.display_name.split(" ")[0];
  // Brands and agencies can't connect; they chat with creators who said "I'm in" to them.
  const state = user && !isMe && !brandChat ? stateFor(user.id, connection) : null;
  // Fill the last row of the Work grid with "Add video" slots, so the empty space is the shape of what goes there.
  const slots = isMe && videos.length < 6 ? (videos.length === 0 ? 3 : (3 - (videos.length % 3)) % 3) : 0;

  const actions = (
    <div className="flex flex-wrap items-center gap-2">
      {isMe && (
        <Link href="/settings/profile" className="btn-dark">
          <Pencil size={16} /> Edit profile
        </Link>
      )}
      {activity && PROFILE_VIEWS_VISIBLE && (
        <Link href="/profile-views" className="btn-secondary">
          <Eye size={16} /> {activity[4].total} profile {activity[4].total === 1 ? "view" : "views"}
          {activity[4].fresh > 0 && <span className="rounded-full bg-ink px-1.5 py-0.5 text-xs leading-none font-semibold text-brand">{activity[4].fresh} new</span>}
        </Link>
      )}
      {state && (
        <>
          {(connection?.status === "accepted" || official) && (
            <Link href={`/messages/${profile.handle}`} className="btn-primary">
              <MessageCircle size={16} /> Message
            </Link>
          )}
          <ConnectPanel otherId={profile.user_id} name={profile.display_name} state={state} />
          <Dropdown
            className="relative"
            summary={
              <>
                <MoreHorizontal size={18} />
                <span className="sr-only">More options</span>
              </>
            }
            summaryClassName="btn-secondary h-10 w-10 cursor-pointer list-none p-0 [&::-webkit-details-marker]:hidden"
          >
            <div className="card absolute right-0 z-20 mt-2 w-52 p-1.5 text-left shadow-lg">
              {state.kind === "connected" && (
                <ConfirmForm action={removeConnection} message={`Remove ${profile.display_name} from your connections?`}>
                  <input type="hidden" name="id" value={state.id} />
                  <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft">
                    <UserMinus size={15} /> Remove connection
                  </button>
                </ConfirmForm>
              )}
              <Link href={`/creators/${profile.handle}/report`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-sunken">
                <Flag size={15} /> Report or block
              </Link>
            </div>
          </Dropdown>
        </>
      )}
      {brandChat?.canChat && (
        <Link href={`/brand/chat/${profile.handle}`} className="btn-primary">
          <MessageCircle size={16} /> Message
        </Link>
      )}
      {admin && shortlisted !== null && !isMe && <ShortlistStar userId={profile.user_id} on={shortlisted} />}
      {admin && !isMe && (
        <Link href={`/admin/users/${profile.user_id}`} className="btn-secondary btn-sm">
          <ShieldCheck size={15} /> Admin details
        </Link>
      )}
      {!user && (
        <Link href={`/login?next=${encodeURIComponent(`/creators/${profile.handle}`)}`} className="btn-primary">
          Sign in to connect
        </Link>
      )}
    </div>
  );

  // Who they are, at a glance, in a compact header: photo and name, one line of details, the bio,
  // and on the right what you can do plus the headline numbers.
  const hero = (
    <section className="card overflow-hidden">
      <div className="h-16 bg-brand-gradient sm:h-20" />
      <div className="flex flex-col gap-4 px-5 pb-5 sm:px-6 md:flex-row md:items-start md:gap-8">
        <div className="min-w-0 flex-1">
          <div className="-mt-10 flex items-end gap-4">
            <AvatarZoom path={profile.photo_path} name={profile.display_name} size={96} className="shrink-0 ring-4 ring-card" />
            <div className="min-w-0 pb-1">
              <h1 className="flex items-center gap-1.5 text-2xl font-semibold tracking-tight">
                <span className="truncate">{profile.display_name}</span>
                {verified && <BadgeCheck size={20} className="shrink-0 text-brand-ink" aria-label="Verified YouTube channel" />}
              </h1>
              {role && <p className="truncate text-sm text-ink">{role}</p>}
            </div>
          </div>
          {achievements.length > 0 && (
            <div className="mt-2">
              <SpotlightBadge achievements={achievements} isMe={isMe} name={profile.display_name} photoUrl={avatarUrl(profile.photo_path)} />
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
            {city && (
              <span className="flex items-center gap-1">
                <MapPin size={14} /> {city}
              </span>
            )}
            {availabilityLabels(profile.availability).map((t) => (
              <span key={t} className="flex items-center gap-1 font-medium text-success">
                <CircleCheck size={14} /> {t}
              </span>
            ))}
            {isMe && profile.is_private && (
              <span className="flex items-center gap-1">
                <Lock size={14} /> Private
              </span>
            )}
            {mutuals.total > 0 && (
              <span className="flex items-center gap-1">
                <Users size={14} /> {mutuals.total} mutual
              </span>
            )}
            {(platforms.length > 0 || isMe) && (
              <SocialIcons platforms={platforms} addHref={isMe ? "/settings/profile#platforms" : undefined} />
            )}
          </div>
          {profile.bio && <p className="mt-3 max-w-2xl text-sm leading-relaxed whitespace-pre-line">{profile.bio}</p>}
        </div>
        <div className="flex shrink-0 flex-col gap-3 md:items-end md:pt-4">
          <div className="flex flex-wrap items-center gap-2 md:justify-end">
            {actions}
            {isMe && <ProfileLink handle={profile.handle} variant="button" />}
          </div>
          {stats.length > 0 && (
            <dl className="grid grid-cols-3 divide-x divide-line rounded-xl border border-line md:w-[320px]">
              {stats.map(([label, value, isVerified], i) => (
                <div key={label} className="flex flex-col-reverse items-center gap-0.5 px-3 py-2.5">
                  {/* The follower number always says whether it was checked (Verified / Unverified). */}
                  {i === 0 && <FollowersBadge checked={isVerified} className="mt-1" />}
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="flex items-center gap-1 text-lg font-semibold tabular-nums">
                    {value}
                    {i > 0 && isVerified && <BadgeCheck size={14} className="text-brand-ink" aria-label="Verified" />}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );

  const about = (profile.skills.length > 0 || profile.niches.length > 0 || profile.languages.length > 0) && (
    <Panel title="About" action={isMe && <EditLink href="/settings/profile#profile" />}>
      <dl className="flex flex-col gap-4 text-sm">
        {profile.skills.length > 0 && (
          <div className="flex flex-col gap-2">
            <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Skills</dt>
            <dd className="flex flex-wrap gap-1.5">
              {profile.skills.map((sk) => (
                <span key={sk} className="chip-strong">
                  {labelFor(SKILLS, sk)}
                </span>
              ))}
            </dd>
          </div>
        )}
        {profile.niches.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-line pt-4">
            <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Niches</dt>
            <dd className="flex flex-wrap gap-1.5">
              {profile.niches.map((n) => (
                <span key={n} className="chip text-ink">
                  {labelFor(NICHES, n)}
                </span>
              ))}
            </dd>
          </div>
        )}
        {profile.languages.length > 0 && (
          <div className="flex flex-col gap-1 border-t border-line pt-4">
            <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Speaks</dt>
            <dd className="font-medium">{profile.languages.map((l) => labelFor(LANGUAGES, l)).join(", ")}</dd>
          </div>
        )}
      </dl>
    </Panel>
  );

  const sideTop = (
    <div className="flex min-w-0 flex-col gap-5">
      {activity && (
        <ProfileActivity
          requests={activity[0]}
          replies={activity[1].filter((c) => c.unread > 0 && !c.last_from_me).slice(0, 3)}
          collabs={activity[2].filter((c) => isOpen(c, now)).slice(0, 3)}
          steps={activity[3]}
          now={now}
        />
      )}
      {about}
      {/* Brands see channels to judge the work, but talk to creators only in Peerpop chat: no contact details (owner, 16 Dec). */}
      {contact && !brandChat && (
        <Panel title="Contact">
          <ContactBox name={profile.display_name} contact={contact} plain />
        </Panel>
      )}
    </div>
  );

  const sideBottom = ((platforms.length > 0 && !guest) || mutuals.total > 0) && (
    <div className="flex min-w-0 flex-col gap-5">
      {platforms.length > 0 && !guest && (
        <Panel title="Channels" action={isMe && <EditLink href="/settings/profile#youtube" />}>
          <div className="flex flex-col gap-3">
            {platforms.map((p) => (
              <PlatformCard key={p.id} account={p} />
            ))}
          </div>
        </Panel>
      )}
      {mutuals.total > 0 && (
        <Panel title={`Mutual connections · ${mutuals.total}`}>
          <ul className="-mx-2 flex flex-col">
            {mutuals.people.map((m) => (
              <li key={m.handle}>
                <Link href={`/creators/${m.handle}`} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium hover:bg-sunken">
                  <Avatar path={m.photo_path} name={m.display_name} size={32} /> {m.display_name}
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );

  const main = (
    <div className="@container flex min-w-0 flex-col gap-5">
      {locked && (
        <div className="card flex flex-col gap-2 p-6">
          <p className="flex items-center gap-2 font-semibold">
            <Lock size={18} /> This profile is private
          </p>
          <p className="text-sm text-muted">Connect with {firstName} to see their posts, videos and Instagram or YouTube.</p>
        </div>
      )}

      {(videos.length > 0 || isMe) && (
        <Panel
          title="Work"
          action={
            isMe &&
            videos.length > 0 &&
            (videos.length < 6 && slots === 0 ? (
              <Link href="/settings/profile#videos" className="btn-secondary btn-sm">
                <Plus size={15} /> Add video
              </Link>
            ) : (
              <EditLink href="/settings/profile#videos" />
            ))
          }
        >
          <div className="grid grid-cols-2 gap-3 @lg:grid-cols-3">
            {videos.map((v) => (
              <figure key={v.id} className="flex flex-col gap-2">
                <VideoEmbed video={v} />
                {v.title && <figcaption className="line-clamp-2 text-xs font-medium text-muted">{v.title}</figcaption>}
              </figure>
            ))}
            {Array.from({ length: slots }, (_, i) => (
              <Link
                key={i}
                href="/settings/profile#videos"
                className={`${i === 2 ? "hidden @lg:flex" : "flex"} aspect-video flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-field/60 bg-card text-sm font-medium text-muted transition-colors hover:border-ink hover:text-ink`}
              >
                <Plus size={20} aria-hidden /> Add video
              </Link>
            ))}
          </div>
          {isMe && videos.length === 0 && <p className="text-sm text-muted">Paste YouTube or Instagram links. They play right here, so collaborators can see your work.</p>}
        </Panel>
      )}

      {guest && (
        <div className="card flex flex-col items-start gap-3 p-6">
          <p className="flex items-center gap-2 font-semibold">
            <Lock size={18} /> Join Peerpop to see {firstName}&apos;s work
          </p>
          <p className="text-sm text-muted">Videos, posts and open projects are for Peerpop members. Sign up in 2 minutes to see them and connect.</p>
          <Link href={`/signup?next=${encodeURIComponent(`/creators/${profile.handle}`)}`} className="btn-primary">
            Join Peerpop
          </Link>
        </div>
      )}

      {collabs.length > 0 && !guest && (
        <Panel title={`Open projects · ${collabs.length}`} flush>
          <ul className="-mx-5 divide-y divide-line border-t border-line sm:-mx-6">
            {collabs.map((c) => (
              <li key={c.id}>
                <Link href={`/collabs/${c.id}`} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface sm:px-6">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sunken text-ink">
                    <CollabIcon size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{c.title}</span>
                    <span className="flex flex-wrap gap-x-3 text-sm text-muted">
                      <span>Needs {c.roles_needed.map((r) => labelFor(SKILLS, r).toLowerCase()).join(", ")}</span>
                      {c.city_slug && (
                        <span className="flex items-center gap-1">
                          <MapPin size={13} /> {labelFor(CITIES, c.city_slug)}
                        </span>
                      )}
                    </span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {(posts.length > 0 || isMe) && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <h2 className="text-base font-semibold tracking-tight">Posts</h2>
            {isMe && posts.length > 0 && (
              <Link href="/home?tab=feed#compose" className="btn-secondary btn-sm">
                <Plus size={15} /> New post
              </Link>
            )}
          </div>
          {posts.length > 0 ? (
            // The same cards as the Home feed: photos, video, likes and comments that open right here.
            posts.map((p) => <PostCard key={p.id} post={p} me={user?.id ?? null} now={now} />)
          ) : (
            <div className="card flex items-center gap-3 border-dashed p-4 text-sm">
              <span className="min-w-0 flex-1 text-muted">No posts yet. Share what you&apos;re working on, or a photo of your setup.</span>
              <Link href="/home?tab=feed#compose" className="btn-secondary btn-sm">
                Write a post
              </Link>
            </div>
          )}
        </section>
      )}

      {!locked && !guest && !isMe && videos.length === 0 && posts.length === 0 && collabs.length === 0 && (
        <div className="empty">
          <p className="font-semibold text-ink">{firstName} hasn&apos;t shared any work yet</p>
          <p className="max-w-sm text-sm">Their videos, posts and open projects will show up here.</p>
        </div>
      )}
    </div>
  );

  // Header across the top; below it the work on the left and the details on the right.
  // Phones: header, about and contact, the work, then channels and mutual connections.
  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-5">
      {note === "reported" && (
        <p className="rounded-xl bg-sunken px-4 py-3 text-sm">Thanks for telling us. We&apos;ll look at this profile and act if it breaks the rules.</p>
      )}
      {hero}
      {/* Wide: work on the left across both rows; details on the right (row 1), channels and mutuals under them (row 2). */}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-2 lg:row-start-1">{sideTop}</div>
        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">{main}</div>
        {sideBottom && <div className="lg:col-start-2 lg:row-start-2">{sideBottom}</div>}
      </div>
    </div>
  );
}

/** On your own profile: jumps to the matching part of Edit profile. */
function EditLink({ href }: { href: string }) {
  return (
    <Link href={href} className="btn-ghost btn-sm -mr-2">
      <Pencil size={14} /> Edit
    </Link>
  );
}

/** One titled section of the profile, in its own card. */
function Panel({
  title,
  action,
  flush = false,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  /** Ends in an edge-to-edge list, so no padding under it. */
  flush?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={`card flex flex-col gap-4 p-5 sm:px-6 ${flush ? "overflow-hidden pb-0!" : ""}`}>
      <header className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

/** The three numbers under the header: the biggest audience across channels, its average views, then `third`. */
function headlineStats(platforms: PlatformAccount[], third: [string, string]): [string, string, boolean][] {
  const reach = (p: PlatformAccount) =>
    p.source === "verified" && p.stats ? (p.stats.followers_hidden ? 0 : (p.stats.followers ?? 0)) : (p.self_followers ?? 0);
  const main = [...platforms].sort((a, b) => reach(b) - reach(a))[0];
  if (!main || (reach(main) === 0 && !(main.source === "verified" && main.stats))) return [];
  const v = main.source === "verified" && main.stats ? main.stats : null;
  const followers = v ? (v.followers_hidden ? "Hidden" : compactNumber(v.followers)) : compactNumber(main.self_followers);
  const views = v ? compactNumber(v.avg_views_last10) : compactNumber(main.self_avg_views);
  return [
    [v && main.platform === "youtube" ? "Subscribers" : "Followers", followers ?? "–", !!v || !!main.checked_at],
    ["Avg views", views ?? "–", !!v && views !== null],
    [third[0], third[1], false],
  ];
}

const PLATFORM_STYLE = {
  youtube: { name: "YouTube", icon: "border border-line bg-white", Glyph: (p: { size: number }) => <YouTubeIcon color size={p.size + 4} /> },
  instagram: { name: "Instagram", icon: "bg-gradient-to-br from-amber-400 via-pink-500 to-violet-600", Glyph: InstagramIcon },
} as const;

function PlatformCard({ account }: { account: PlatformAccount }) {
  const style = PLATFORM_STYLE[account.platform];
  const verified = account.source === "verified";
  // A self-typed number Peerpop checked by hand also counts as Verified (SQL 39).
  const checked = !verified && !!account.checked_at;
  const followers = compactNumber(account.self_followers);
  return (
    <a href={account.url ?? "#"} target="_blank" rel="noreferrer" className="flex flex-col gap-3 rounded-xl border border-line p-4 transition-colors hover:bg-surface">
      <span className="flex items-center gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${style.icon}`}>
          <style.Glyph size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{style.name}</span>
          <span className="block truncate text-xs text-muted">{account.handle ?? account.url?.replace(/^https:\/\/(www\.)?/, "")}</span>
        </span>
        {verified || (checked && followers) ? (
          <span className="chip-brand" title={checked ? "Checked by Peerpop" : undefined}>
            <BadgeCheck size={13} /> Verified
          </span>
        ) : (
          followers && (
            <span className="chip" title="Typed by the creator, not checked by Peerpop yet">
              Unverified
            </span>
          )
        )}
      </span>
      {verified && account.stats && <YouTubeStats stats={account.stats} />}
      {!verified && followers && (
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl bg-sunken px-3 py-2.5">
            <p className="text-xs font-medium text-muted">Followers</p>
            <p className="font-bold">{followers}</p>
          </div>
          {account.self_avg_views !== null && (
            <div className="rounded-xl bg-sunken px-3 py-2.5">
              <p className="text-xs font-medium text-muted">Avg views</p>
              <p className="font-bold">{compactNumber(account.self_avg_views)}</p>
            </div>
          )}
        </div>
      )}
    </a>
  );
}
