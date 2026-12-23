import {
  Bell,
  Eye,
  BriefcaseBusiness,
  Handshake,
  House,
  KeyRound,
  LayoutGrid,
  LogOut,
  MessageCircle,
  Pencil,
  Search,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { CollabIcon } from "./brand-icons";
import Link from "next/link";
import { Suspense } from "react";
import { looksLikeAdmin } from "@/lib/admin/access";
import { countWaitingInterests } from "@/lib/collabs/data";
import { countReceived } from "@/lib/connections/data";
import { countUnreadMessages } from "@/lib/messages/data";
import { countUnreadBrandMessages } from "@/lib/brand-collabs/data";
import { getOwnOrganisation } from "@/lib/org/data";
import { ensureProfile } from "@/lib/profile/ensure";
import { PROFILE_VIEWS_VISIBLE } from "@/lib/profile/visits";
import { createClient } from "@/lib/supabase/server";
import { Avatar } from "./avatar";
import { CountBadge } from "./count-badge";
import { CreateMenu } from "./create-menu";
import { Dropdown } from "./dropdown";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";
import { getSessionUser } from "@/lib/supabase/session";
import { isV2 } from "@/lib/mock";
import { Briefcase } from "lucide-react";

function Badge({ count }: { count: number }) {
  return <CountBadge count={count} className="absolute -top-1 -right-1 ring-2 ring-brand" />;
}

// The blur lives on a pseudo-element: a blurred parent would pin the phone tab bar to the header.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/5 before:absolute before:inset-0 before:-z-10 before:bg-brand">
      <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center gap-2 px-4 lg:px-6">
        <div className="mr-auto">
          <Logo />
        </div>
        {/* The session is only known per request, so the account part streams in. */}
        <Suspense fallback={null}>
          <AccountNav />
        </Suspense>
      </div>
    </header>
  );
}

async function AccountNav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await getSessionUser(supabase);

  if (!user) {
    return (
      <>
        <nav className="hidden items-center gap-1 sm:flex">
          <NavLink href="/creators">Find creators</NavLink>
        </nav>
        {/* Jumps to the real open collabs on the homepage. */}
        <Link href="/#live-collabs" className="btn-sm btn gap-2 px-2 text-ink hover:bg-black/10 sm:px-3">
          <span className="relative flex h-2.5 w-2.5" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22c55e] opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#22c55e] ring-1 ring-ink/30" />
          </span>
          Live Collabs
        </Link>
        <Link href="/login" className="btn-sm btn hidden text-ink hover:bg-black/10 sm:inline-flex">
          Sign in
        </Link>
        <Link href="/login" className="btn-dark btn-sm">
          <span className="sm:hidden">Join</span>
          <span className="hidden sm:inline">Join Peerpop</span>
        </Link>
      </>
    );
  }

  const [requests, creatorMessages, { count: unread }, { data: found }, imIn, { count: openCollabs }, brandMessages, isAdmin] =
    await Promise.all([
      countReceived(supabase, user.id),
      countUnreadMessages(supabase, user.id),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("read_at", null),
      supabase
        .from("creator_profiles")
        .select("handle, display_name, photo_path")
        .eq("user_id", user.id)
        .maybeSingle(),
      countWaitingInterests(supabase, user.id),
      supabase
        .from("collab_posts")
        .select("id", { count: "exact", head: true })
        .eq("status", "open")
        .gt("closes_at", new Date().toISOString()),
      // Chats with brands count too (creators), and are the only chats brands have.
      countUnreadBrandMessages(supabase, user.id),
      // Admin emails, plus the official Peerpop account.
      looksLikeAdmin(supabase, user),
    ]);
  const messages = creatorMessages + brandMessages;

  // Password and code logins skip the OAuth callback, so the first page they see makes the profile.
  let profile = found;
  // Brand and agency logins see only their own small menu, never the creator one.
  if (!profile) {
    const org = await getOwnOrganisation(supabase, user.id);
    if (org) return <OrganisationNav name={org.org_name} logo={org.logo_path} handle={org.handle} unread={brandMessages} />;
  }
  if (!profile) {
    try {
      const { profile: made } = await ensureProfile(supabase, user);
      profile = {
        handle: made.handle,
        display_name: made.display_name,
        photo_path: made.photo_path,
      };
    } catch {
      profile = null;
    }
  }

  const v2 = await isV2();
  return (
    <SignedIn
      v2={v2}
      requests={requests}
      imIn={imIn}
      openCollabs={openCollabs ?? 0}
      messages={messages}
      unread={unread ?? 0}
      profile={profile}
      isAdmin={isAdmin}
    />
  );
}

/** The header for brand and agency logins: Home, Find creators, Collabs, their page and Log out. (Post a brand collab lives on their Home, not up here.) */
function OrganisationNav({ name, logo, handle, unread }: { name: string; logo: string | null; handle: string | null; unread: number }) {
  const item = "btn-sm btn relative gap-1.5 px-2 text-ink hover:bg-black/10 sm:px-3";
  return (
    <div className="flex items-center gap-0.5 sm:gap-2">
      <Link href="/brand" className={item} aria-label="Home">
        <House size={17} /> <span className="hidden md:inline">Home</span>
        <Badge count={unread} />
      </Link>
      <Link href="/creators" className={item} aria-label="Find creators">
        <Search size={17} /> <span className="hidden md:inline">Find creators</span>
      </Link>
      <Link href="/collabs" className={item} aria-label="Collabs">
        <Handshake size={17} /> <span className="hidden md:inline">Collabs</span>
      </Link>
      <Link href={handle ? `/b/${handle}` : "/brand/profile"} className="flex items-center gap-2 rounded-full p-1 text-sm font-semibold text-ink hover:bg-black/10 xl:pl-2" aria-label="Your page">
        <span className="hidden max-w-[140px] truncate xl:inline">{name}</span>
        <Avatar path={logo} name={name} size={32} />
      </Link>
      {/* Phones have no room for it here: Log out is on Edit profile (tap your logo). */}
      <form action="/auth/signout" method="post" className="hidden sm:block">
        <button type="submit" className="btn-sm btn px-2 text-ink hover:bg-black/10" aria-label="Log out">
          <LogOut size={16} /> <span className="hidden xl:inline">Log out</span>
        </button>
      </form>
    </div>
  );
}

function SignedIn({
  v2,
  requests,
  imIn,
  openCollabs,
  messages,
  unread,
  profile,
  isAdmin,
}: {
  v2?: boolean;
  requests: number;
  /** "I'm in" requests waiting for an answer on my collabs. */
  imIn: number;
  /** Open collabs anyone can join, shown on the phone's Collabs tab so members notice them. */
  openCollabs: number;
  messages: number;
  unread: number;
  profile: {
    handle: string;
    display_name: string;
    photo_path: string | null;
  } | null;
  isAdmin: boolean;
}) {
  if (v2) return <SignedInV2 requests={requests} imIn={imIn} messages={messages} unread={unread} profile={profile} />;
  return (
    <>
      <nav className="hidden items-center gap-1 md:flex">
        <NavLink href="/home">
          <House size={17} /> Home
        </NavLink>
        <NavLink href="/creators">
          <Search size={17} /> Creators
        </NavLink>
        <NavLink href="/collabs">
          <CollabIcon size={17} /> Collabs
          <Badge count={imIn} />
        </NavLink>
        {/* From laptop width only: on smaller tablets the menu would run out of room (Brand Collabs is on Home). */}
        <span className="hidden lg:contents">
          <NavLink href="/brands">
            <BriefcaseBusiness size={17} /> Brands
          </NavLink>
        </span>
        <NavLink href="/groups">
          <LayoutGrid size={17} /> Groups
        </NavLink>
        <NavLink href="/network">
          <Users size={17} /> Network
          <Badge count={requests} />
        </NavLink>
      </nav>
      <Link
        href="/messages"
        aria-label={messages ? `Messages, ${messages} unread` : "Messages"}
        className="relative ml-1 flex h-10 w-10 items-center justify-center rounded-full text-ink/75 transition hover:bg-black/10 hover:text-ink"
      >
        <MessageCircle size={20} />
        <Badge count={messages} />
      </Link>
      <Link
        href="/notifications"
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        className="relative ml-1 flex h-10 w-10 items-center justify-center rounded-full text-ink/75 transition hover:bg-black/10 hover:text-ink"
      >
        <Bell size={20} />
        <Badge count={unread ?? 0} />
      </Link>
      <Dropdown
        className="group relative"
        summaryClassName="flex cursor-pointer list-none items-center rounded-full ring-black/20 transition hover:ring-4 [&::-webkit-details-marker]:hidden"
        summary={
          <span className="relative">
            <Avatar
              path={profile?.photo_path ?? null}
              name={profile?.display_name ?? "You"}
              size={36}
            />
            {/* Network lives in this menu on phones, so its waiting requests show here. */}
            <span className="md:hidden">
              <Badge count={requests} />
            </span>
          </span>
        }
      >
        <div className="card absolute right-0 mt-2 w-56 overflow-hidden p-1.5 shadow-xl">
          {profile && (
            <>
              <div className="px-3 py-2">
                <p className="truncate text-sm font-semibold">
                  {profile.display_name}
                </p>
              </div>
              <div className="my-1 h-px bg-line" />
              <Link
                href={`/creators/${profile.handle}`}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-sunken"
              >
                <User size={16} className="text-muted" /> View my profile
              </Link>
              <Link
                href="/settings/profile"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-sunken"
              >
                <Pencil size={16} className="text-muted" /> Edit profile
              </Link>
              {PROFILE_VIEWS_VISIBLE && (
                <Link
                  href="/profile-views"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-sunken"
                >
                  <Eye size={16} className="text-muted" /> Who viewed my profile
                </Link>
              )}
            </>
          )}
          <Link
            href="/network"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-sunken md:hidden"
          >
            <Users size={16} className="text-muted" /> Network
            <CountBadge count={requests} className="ml-auto" />
          </Link>
          <Link
            href="/groups"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-sunken md:hidden"
          >
            <LayoutGrid size={16} className="text-muted" /> Groups
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-sunken"
            >
              <ShieldCheck size={16} className="text-muted" /> Admin
            </Link>
          )}
          <Link
            href="/settings/password"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-sunken"
          >
            <KeyRound size={16} className="text-muted" /> Change password
          </Link>
          <form action="/auth/signout" method="post">
            <button className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-sunken">
              <LogOut size={16} className="text-muted" /> Sign out
            </button>
          </form>
        </div>
      </Dropdown>

      {/* Phones get a bottom bar of easy-reach keys instead of the header links, with Create in the middle. */}
      <nav data-bottom-bar className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card pb-[max(env(safe-area-inset-bottom),6px)] shadow-[0_-4px_16px_rgba(0,0,0,0.04)] md:hidden">
        <div className="mx-auto flex h-16 max-w-md items-center px-1">
          <NavLink href="/home" variant="tab" icon={<House size={22} />}>
            Home
          </NavLink>
          <NavLink
            href="/creators"
            variant="tab"
            except={profile ? `/creators/${profile.handle}` : undefined}
            icon={<Search size={22} />}
          >
            Creators
          </NavLink>
          <CreateMenu />
          <NavLink
            href="/collabs"
            variant="tab"
            icon={
              <>
                <CollabIcon size={22} />
                {/* Someone waiting on my collab beats the open count. */}
                {imIn > 0 ? (
                  <Badge count={imIn} />
                ) : (
                  <CountBadge
                    count={openCollabs}
                    label={`${openCollabs} open collabs`}
                    tone="dark"
                    className="absolute -top-1 -right-1 ring-2 ring-card"
                  />
                )}
              </>
            }
          >
            Collabs
          </NavLink>
          <NavLink
            href={profile ? `/creators/${profile.handle}` : "/settings/profile"}
            variant="tab"
            icon={<User size={22} />}
          >
            Profile
          </NavLink>
        </div>
      </nav>
    </>
  );
}

/** MOCKUP ONLY: white header, Home / Discover / My Network / Groups / Opportunities; phone bar Home, Discover, Network, Opportunities, Profile. */
function SignedInV2({ requests, imIn, messages, unread, profile }: { requests: number; imIn: number; messages: number; unread: number; profile: { handle: string; display_name: string; photo_path: string | null } | null }) {
  const B = ({ count }: { count: number }) => <CountBadge count={count} className="absolute -top-1 -right-1 ring-2 ring-white" />;
  const icon = "relative ml-1 flex h-10 w-10 items-center justify-center rounded-full text-ink/75 transition hover:bg-sunken hover:text-ink";
  return (
    <>
      <style>{`header.sticky::before{background:#fff!important} header.sticky{border-bottom-color:var(--line)!important} [data-v2nav] a{color:color-mix(in srgb,var(--ink) 70%,transparent)} [data-v2nav] a:hover{background:var(--sunken)} [data-v2nav] a[aria-current=page]{background:var(--brand)!important;color:var(--ink)} [data-bottom-bar] a[aria-current=page] > span:first-child{background:var(--brand)} [data-bottom-bar] a > span:last-child{font-size:11px;letter-spacing:-0.01em}`}</style>
      <nav data-v2nav className="hidden items-center gap-1 md:flex">
        <NavLink href="/home"><House size={17} /> Home</NavLink>
        <NavLink href="/creators"><Search size={17} /> Discover</NavLink>
        <NavLink href="/network"><Users size={17} /> My Network<B count={requests} /></NavLink>
        <NavLink href="/groups"><LayoutGrid size={17} /> Groups</NavLink>
        <NavLink href="/collabs"><Briefcase size={17} /> Opportunities<B count={imIn} /></NavLink>
      </nav>
      <Link href="/messages" aria-label="Messages" className={icon}><MessageCircle size={20} /><B count={messages} /></Link>
      <Link href="/notifications" aria-label="Notifications" className={icon}><Bell size={20} /><B count={unread} /></Link>
      <span className="ml-1 rounded-full ring-1 ring-line"><Avatar path={profile?.photo_path ?? null} name={profile?.display_name ?? "You"} size={36} /></span>
      <nav data-bottom-bar className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card pb-[max(env(safe-area-inset-bottom),6px)] shadow-[0_-4px_16px_rgba(0,0,0,0.04)] md:hidden">
        <div className="mx-auto flex h-16 max-w-md items-center px-1">
          <NavLink variant="tab" href="/home" icon={<House size={22} />}>Home</NavLink>
          <NavLink variant="tab" href="/creators" icon={<Search size={22} />}>Discover</NavLink>
          <NavLink variant="tab" href="/network" icon={<><Users size={22} /><B count={requests} /></>}>Network</NavLink>
          <NavLink variant="tab" href="/collabs" icon={<><Briefcase size={22} /><B count={imIn} /></>}>Opportunities</NavLink>
          <NavLink variant="tab" href={profile ? `/creators/${profile.handle}` : "/settings/profile"} icon={<User size={22} />}>Profile</NavLink>
        </div>
      </nav>
    </>
  );
}

