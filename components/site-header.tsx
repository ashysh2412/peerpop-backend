import {
  Bell,
  Eye,
  BriefcaseBusiness,
  Handshake,
  House,
  KeyRound,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  Pencil,
  Search,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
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
import { Dropdown } from "./dropdown";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";
import { getSessionUser } from "@/lib/supabase/session";

function Badge({ count, on = "brand" }: { count: number; on?: "brand" | "card" }) {
  return <CountBadge count={count} className={`absolute -top-1 -right-1 ring-2 ${on === "card" ? "ring-card" : "ring-brand"}`} />;
}

// The blur lives on a pseudo-element: a blurred parent would pin the phone tab bar to the header.
// Signed-in creators get a clean white header (yellow only marks where you are and main actions);
// signed-out visitors and brand logins keep the yellow one.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/5 before:absolute before:inset-0 before:-z-10 before:bg-brand has-[[data-member-nav]]:border-line has-[[data-member-nav]]:before:bg-card">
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
          <NavLink href="/#features">Why Peerpop</NavLink>
          <NavLink href="/creators">Find creators</NavLink>
        </nav>
        {/* Jumps to the real open collabs on the homepage. */}
        <Link href="/#live-collabs" className="btn-sm btn gap-2 px-2 text-ink hover:bg-black/10 sm:px-3">
          <span className="relative flex h-2.5 w-2.5" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22c55e] opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#22c55e] ring-1 ring-ink/30" />
          </span>
          <span className="max-[379px]:hidden">Live Projects</span>
          <span className="min-[380px]:hidden">Live</span>
        </Link>
        <Link href="/login" className="btn-sm btn hidden text-ink hover:bg-black/10 sm:inline-flex">
          Sign in
        </Link>
        <Link href="/signup" className="btn-dark btn-sm">
          <span className="sm:hidden">Join</span>
          <span className="hidden sm:inline">Join Peerpop</span>
        </Link>
        {/* Phones have no room for the top links, so they sit behind a menu button. */}
        <Dropdown
          className="relative sm:hidden"
          summaryClassName="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full text-ink hover:bg-black/10 [&::-webkit-details-marker]:hidden"
          summary={
            <>
              <Menu size={22} aria-hidden />
              <span className="sr-only">Menu</span>
            </>
          }
        >
          <div className="card absolute right-0 mt-2 w-56 overflow-hidden p-1.5 shadow-xl">
            <Link href="/creators" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-sunken">
              <Search size={16} className="text-muted" /> Find creators
            </Link>
            <Link href="/#features" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-sunken">
              <Handshake size={16} className="text-muted" /> Why Peerpop
            </Link>
            <div className="my-1 h-px bg-line" />
            <Link href="/login" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-sunken">
              <KeyRound size={16} className="text-muted" /> Sign in
            </Link>
          </div>
        </Dropdown>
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
    if (org) return <OrganisationNav name={org.org_name ?? "Your brand"} logo={org.logo_path} handle={org.handle} unread={brandMessages} />;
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

  return (
    <SignedIn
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
      <Link href="/collabs" className={item} aria-label="Creative Projects">
        <Handshake size={17} /> <span className="hidden md:inline">Creative Projects</span>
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
  requests,
  imIn,
  openCollabs,
  messages,
  unread,
  profile,
  isAdmin,
}: {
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
  return (
    <>
      {/* Home, Discover, My Network, Groups, Opportunities (creator projects + brand deals). */}
      <nav data-member-nav className="hidden items-center gap-1 md:flex">
        <NavLink href="/home">
          <House size={17} /> <span className="sr-only lg:not-sr-only">Home</span>
        </NavLink>
        <NavLink href="/creators" except={profile ? `/creators/${profile.handle}` : undefined}>
          <Search size={17} /> <span className="sr-only lg:not-sr-only">Discover</span>
        </NavLink>
        <NavLink href="/network">
          <Users size={17} /> <span className="sr-only lg:not-sr-only">My Network</span>
          <Badge count={requests} on="card" />
        </NavLink>
        <NavLink href="/groups">
          <LayoutGrid size={17} /> <span className="sr-only lg:not-sr-only">Groups</span>
        </NavLink>
        <NavLink href="/collabs" also={["/brands"]}>
          <BriefcaseBusiness size={17} /> <span className="sr-only lg:not-sr-only">Opportunities</span>
          <Badge count={imIn} on="card" />
        </NavLink>
      </nav>
      <Link
        href="/messages"
        aria-label={messages ? `Messages, ${messages} unread` : "Messages"}
        className="relative ml-1 flex h-10 w-10 items-center justify-center rounded-full text-ink/75 transition hover:bg-sunken hover:text-ink"
      >
        <MessageCircle size={20} />
        <Badge count={messages} on="card" />
      </Link>
      <Link
        href="/notifications"
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        className="relative ml-1 flex h-10 w-10 items-center justify-center rounded-full text-ink/75 transition hover:bg-sunken hover:text-ink"
      >
        <Bell size={20} />
        <Badge count={unread ?? 0} on="card" />
      </Link>
      <Dropdown
        className="group relative"
        summaryClassName="flex cursor-pointer list-none items-center rounded-full ring-1 ring-line transition hover:ring-4 hover:ring-brand/40 [&::-webkit-details-marker]:hidden"
        summary={
          <span className="relative">
            <Avatar
              path={profile?.photo_path ?? null}
              name={profile?.display_name ?? "You"}
              size={36}
            />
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

      {/* Phones: Home, Discover, Network, Opportunities, Profile. Posts start from the box on Home, collabs from Opportunities, Groups from the photo menu. */}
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
            Discover
          </NavLink>
          <NavLink
            href="/network"
            variant="tab"
            icon={
              <>
                <Users size={22} />
                <Badge count={requests} on="card" />
              </>
            }
          >
            Network
          </NavLink>
          <NavLink
            href="/collabs"
            variant="tab"
            also={["/brands"]}
            icon={
              <>
                <BriefcaseBusiness size={22} />
                {/* Someone waiting on my project beats the open count. */}
                {imIn > 0 ? (
                  <Badge count={imIn} on="card" />
                ) : (
                  <CountBadge
                    count={openCollabs}
                    label={`${openCollabs} open projects`}
                    tone="dark"
                    className="absolute -top-1 -right-1 ring-2 ring-card"
                  />
                )}
              </>
            }
          >
            Opportunities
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
