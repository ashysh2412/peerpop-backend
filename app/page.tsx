import { ArrowRight, BadgeCheck, Check, ChevronDown, ChevronRight, Eye, Lock, MapPin, UserPlus, Users } from "lucide-react";
import { InstagramIcon, YouTubeIcon } from "@/components/brand-icons";
import { CollabIcon } from "@/components/brand-icons";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { SpotlightHome } from "@/components/spotlight-home";
import { LiveCollabs } from "@/components/live-collabs";
import { MeetYourIndustry } from "@/components/meet-your-industry";
import { Arrow, Heart, Scribble, Sparks, Squiggle, Star, Zigzag } from "@/components/doodles";
import { Reveal } from "@/components/reveal";
import { SiteFooter } from "@/components/site-footer";
import { NICHES, POPULAR_NICHES, SKILLS } from "@/lib/catalog";

// The characters in /public/characters are Open Peeps by Pablo Stanley (CC0), drawn with DiceBear.
// Names and numbers on this page are made-up examples, not real accounts.
type Who = "riya" | "arjun" | "sana" | "kabir" | "neha" | "om" | "isha" | "rohan" | "dev" | "meera";

function Peep({ who, size, className = "" }: { who: Who; size: number; className?: string }) {
  return <Image src={`/characters/${who}.svg`} alt="" width={size} height={size} unoptimized className={className} />;
}

/** A character in a round sticker, for avatars. */
function Face({ who, size, bg = "bg-pop-lilac" }: { who: Who; size: number; bg?: string }) {
  return (
    <span className={`flex shrink-0 items-end justify-center overflow-hidden rounded-full border-2 border-ink ${bg}`} style={{ width: size, height: size }}>
      <Peep who={who} size={size} />
    </span>
  );
}

function Bubble({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`absolute rounded-2xl border-2 border-ink bg-card px-3 py-1.5 font-hand text-xl leading-none font-bold whitespace-nowrap shadow-[3px_3px_0_var(--ink)] ${className}`}
    >
      {children}
    </span>
  );
}

const TYPES: { label: string; who: Who; bg: string }[] = [
  { label: "Anchors", who: "riya", bg: "bg-pop-yellow" },
  { label: "Editors", who: "arjun", bg: "bg-pop-sky" },
  { label: "Comedians", who: "om", bg: "bg-pop-pink" },
  { label: "Videographers", who: "kabir", bg: "bg-pop-mint" },
  { label: "Photographers", who: "neha", bg: "bg-pop-lilac" },
  { label: "Food creators", who: "isha", bg: "bg-pop-yellow" },
  { label: "Musicians", who: "rohan", bg: "bg-pop-sky" },
  { label: "Fashion creators", who: "sana", bg: "bg-pop-pink" },
  { label: "Scriptwriters", who: "dev", bg: "bg-pop-mint" },
  { label: "Voiceover artists", who: "meera", bg: "bg-pop-lilac" },
];

const STEPS = [
  { title: "Build your profile", text: "Your skills, niche, city and Instagram or YouTube. Two minutes.", bg: "bg-pop-yellow", tilt: "-rotate-2" },
  { title: "Show your work", text: "Your best videos and photos, with real follower numbers checked by Peerpop.", bg: "bg-pop-sky", tilt: "rotate-1" },
  { title: "Meet your people", text: "Find creators by city, niche and skill. Connect with a short note.", bg: "bg-pop-mint", tilt: "-rotate-1" },
  { title: "Grow together", text: "Chat, team up on a project, find brand deals. Ek reel. Do audience.", bg: "bg-pop-pink", tilt: "rotate-2" },
];

const FAQ = [
  {
    q: "Who can join Peerpop?",
    a: "Any creator in India: YouTubers, Instagram creators, anchors, editors, scriptwriters, videographers, photographers and voiceover artists. You can join from any of 181 cities.",
  },
  { q: "Is it free?", a: "Yes. Creating a profile, searching, connecting and posting projects are all free." },
  {
    q: "How are YouTube stats verified?",
    a: "You add a short code to your channel description, and we confirm you own the channel. After that, subscribers and average views come straight from YouTube and refresh every day.",
  },
  {
    q: "What about Instagram?",
    a: "You can add your Instagram today, and the numbers show as self-reported. Verified Instagram stats come once Meta approves our app.",
  },
  {
    q: "Who sees my phone number or email?",
    a: "Only creators you've connected with. Your contact details stay hidden until both of you accept the connection.",
  },
  {
    q: "How do projects work?",
    a: "Post an idea, like a Marathi anchor for a food series. Creators with that skill or in your city get an alert, raise a hand, and you pick who to work with.",
  },
];

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="font-hand text-2xl font-bold text-brand-ink">{children}</p>;
}

function Feature({
  eyebrow,
  title,
  text,
  points,
  visual,
  note,
  flip = false,
}: {
  eyebrow: string;
  title: string;
  text: string;
  points: string[];
  visual: ReactNode;
  note: string;
  flip?: boolean;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-2 lg:gap-16">
      <Reveal from={flip ? "right" : "left"} className={`flex flex-col gap-4 ${flip ? "lg:order-2" : ""}`}>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h3 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">{title}</h3>
        <p className="text-lg leading-relaxed text-muted">{text}</p>
        <ul className="flex flex-col gap-2.5 pt-1">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-3 text-[15px]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-pop-mint">
                <Check size={11} strokeWidth={3.5} />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal from={flip ? "left" : "right"} delay={120} className={`relative ${flip ? "lg:order-1" : ""}`}>
        <div aria-hidden className="relative">
          <div className={`absolute inset-0 rounded-[2rem] border-2 border-ink ${flip ? "rotate-2 bg-pop-yellow" : "-rotate-2 bg-pop-lilac"}`} />
          <div className="relative rounded-[2rem] border-2 border-ink bg-card p-5 transition duration-300 hover:-translate-y-1 hover:rotate-[-0.5deg] sm:p-7">
            {visual}
          </div>
          <p
            className={`absolute -top-9 flex items-center gap-1 font-hand text-2xl font-bold text-ink ${flip ? "-left-2 sm:-left-6" : "-right-2 sm:-right-6"}`}
          >
            {note}
            <Arrow className={`h-8 w-12 text-brand-ink ${flip ? "" : "-scale-x-100"}`} />
          </p>
        </div>
      </Reveal>
    </div>
  );
}

function ProfileMock() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Face who="riya" size={72} bg="bg-pop-yellow" />
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-lg font-semibold">
            Riya Kulkarni <BadgeCheck size={18} className="text-brand-ink" />
          </p>
          <p className="flex items-center gap-1 text-sm text-muted">
            <MapPin size={13} /> Pune · Food, Travel
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {["Anchor", "Editor", "Scriptwriter"].map((s, i) => (
          <span key={s} className={`rounded-full border-2 border-ink px-3 py-0.5 text-xs font-bold ${["bg-pop-pink", "bg-pop-sky", "bg-pop-mint"][i]}`}>
            {s}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-3 divide-x-2 divide-dashed divide-line rounded-2xl border-2 border-ink py-3 text-center">
        {[
          ["128K", "subscribers"],
          ["22K", "avg views"],
          ["2/wk", "uploads"],
        ].map(([n, l]) => (
          <div key={l}>
            <p className="text-lg font-semibold">{n}</p>
            <p className="text-xs text-muted">{l}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <span className="flex items-center gap-1.5 rounded-full bg-gradient-to-br from-amber-400 via-pink-500 to-violet-600 px-3 py-1 text-xs font-semibold text-white">
          <InstagramIcon size={14} /> Instagram
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold">
          <YouTubeIcon color size={16} /> YouTube
        </span>
        <span className="flex items-center gap-1.5 rounded-full border-2 border-ink bg-pop-yellow px-3 py-0.5 text-xs font-bold">
          <CollabIcon size={14} /> Projects done
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2" aria-hidden>
        {["bg-pop-sky", "bg-pop-mint", "bg-pop-pink"].map((bg, i) => (
          <div key={bg} className={`flex aspect-[4/5] items-end justify-center overflow-hidden rounded-xl border-2 border-ink ${bg}`}>
            <Peep who={(["arjun", "isha", "kabir"] as Who[])[i]} size={90} className="h-auto w-full" />
          </div>
        ))}
      </div>
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
        <span className="flex items-center gap-1 rounded-full border-2 border-ink bg-pop-mint px-2 py-0.5 font-bold text-ink">
          <BadgeCheck size={13} /> Verified
        </span>
        Peerpop checked these numbers
      </p>
    </div>
  );
}

/** "Your network" in the app, drawn as overlapping cards: what you see once you're connected. */
function NetworkKitMock() {
  return (
    <div className="relative flex flex-col gap-4">
      <div className="rounded-2xl border-2 border-ink bg-card p-4 shadow-[4px_4px_0_var(--ink)]">
        <p className="font-semibold">My Network</p>
        <p className="mb-2 text-xs text-muted">Everyone you know on Peerpop, in one place</p>
        {[
          [UserPlus, "Connect requests"],
          [Users, "Your connections"],
          [Eye, "Who viewed your profile"],
        ].map(([Icon, label]) => {
          const I = Icon as typeof Users;
          return (
            <div key={label as string} className="flex items-center gap-3 border-t border-line py-2.5 text-sm font-medium">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pop-yellow"><I size={16} /></span>
              <span className="flex-1">{label as string}</span>
              <ChevronRight size={16} className="text-muted" />
            </div>
          );
        })}
      </div>
      <div className="-mt-2 ml-6 flex rotate-2 items-center gap-3 rounded-2xl border-2 border-ink bg-card p-3 shadow-[4px_4px_0_var(--ink)]">
        <Face who="sana" size={44} bg="bg-pop-pink" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">New connect request</p>
          <p className="truncate text-xs text-muted">&ldquo;Loved your food reels. Shoot together?&rdquo;</p>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink bg-pop-yellow"><Check size={16} strokeWidth={3} /></span>
      </div>
      <div className="mr-8 flex -rotate-1 items-center gap-3 rounded-2xl border-2 border-ink bg-pop-mint/40 p-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-card"><Lock size={16} /></span>
        <p className="text-xs text-ink/80"><span className="font-semibold text-ink">Contact unlocked.</span> WhatsApp and email show only after you both say yes.</p>
      </div>
    </div>
  );
}

/** The messy sticker collage in the hero. */
function HeroCollage() {
  const cards: { who: Who; bg: string; pos: string; size: number; anim: string }[] = [
    { who: "riya", bg: "bg-pop-yellow", pos: "left-[22%] top-[8%] w-[48%] -rotate-6", size: 220, anim: "animate-float" },
    { who: "arjun", bg: "bg-pop-sky", pos: "left-0 top-[46%] w-[36%] rotate-6", size: 170, anim: "animate-float-slow [animation-delay:-2s]" },
    { who: "kabir", bg: "bg-pop-mint", pos: "right-0 top-[38%] w-[38%] -rotate-3", size: 180, anim: "animate-float [animation-delay:-4s]" },
    { who: "neha", bg: "bg-pop-pink", pos: "left-[30%] bottom-0 w-[34%] rotate-3", size: 160, anim: "animate-float-slow [animation-delay:-1s]" },
  ];
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[520px]" aria-hidden>
      <Star className="absolute top-[4%] left-[6%] h-10 w-10 animate-spin-slow text-pop-yellow" />
      <Sparks className="absolute top-[2%] right-[14%] h-10 w-10 text-brand-ink" />
      <Heart className="absolute right-[6%] bottom-[14%] h-9 w-9 animate-wiggle text-pop-pink" />
      <Zigzag className="absolute bottom-[4%] left-[2%] h-6 w-20 text-pop-mint" />
      <Scribble className="absolute top-[30%] right-[2%] h-12 w-24 text-pop-lilac" />
      {cards.map((c) => (
        <div key={c.who} className={`absolute ${c.pos}`}>
          <div className={c.anim}>
            <div className={`overflow-hidden rounded-[1.75rem] border-[3px] border-ink ${c.bg} shadow-[6px_6px_0_var(--ink)]`}>
              <Peep who={c.who} size={c.size} className="h-auto w-full" />
            </div>
          </div>
        </div>
      ))}
      <Bubble className="top-[2%] left-[52%] rotate-3">let&apos;s shoot Sunday! 📸</Bubble>
      <Bubble className="top-[40%] left-[-2%] -rotate-6">I&apos;m in! 🙋</Bubble>
      <Bubble className="right-0 -bottom-[6%] rotate-3 sm:top-[30%] sm:right-[-4%] sm:bottom-auto sm:rotate-6">still editing at 1 a.m. 😴</Bubble>
      <span className="absolute right-[18%] bottom-[22%] flex rotate-6 items-center gap-1 rounded-full border-2 border-ink bg-card px-3 py-1 text-xs font-bold shadow-[3px_3px_0_var(--ink)]">
        <BadgeCheck size={14} className="text-brand-ink" /> 128K verified
      </span>
    </div>
  );
}

// Signed-in visitors are sent to /home by proxy.ts, so this page stays static.
export default function LandingPage() {
  return (
    <>
      <main className="flex-1 overflow-x-clip">
      <section className="relative">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_20%_0%,var(--glow-1),transparent),radial-gradient(40%_40%_at_90%_10%,var(--glow-2),transparent)]" />
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:pt-16 lg:grid-cols-[1fr_1fr]">
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="-rotate-2 self-start rounded-full border-2 border-ink bg-pop-yellow px-3 py-1 text-[13px] font-bold shadow-[3px_3px_0_var(--ink)]">
                The professional network for creators
              </span>
            </div>
            <h1 className="text-5xl leading-[1.02] font-semibold tracking-tight sm:text-7xl">
              Your talent. Your people.{" "}
              <span className="relative inline-block">
                <span className="animate-shimmer bg-[linear-gradient(90deg,var(--grad-1),var(--grad-2),var(--grad-3),var(--grad-2),var(--grad-1))] bg-[length:200%_auto] bg-clip-text text-transparent">
                  Your future.
                </span>
                <Squiggle className="absolute -bottom-3 left-0 h-4 w-full text-pop-yellow" />
                <Star className="absolute -top-4 -right-7 h-8 w-8 animate-spin-slow text-pop-pink" />
              </span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted">
              Picture a food creator in Pune. She films all day and edits alone till 1 a.m. Then she meets an editor who lives ten minutes away.{" "}
              <span className="font-semibold text-ink">Tonight, she&apos;s asleep by 11.</span>
            </p>
            <div className="relative flex flex-wrap items-center gap-3">
              <Link href="/login" className="btn-primary btn-lg transition hover:-rotate-2">
                Build your profile <ArrowRight size={18} />
              </Link>
              <Link href="/creators" className="btn btn-lg border-2 border-ink bg-card shadow-[3px_3px_0_var(--ink)] transition hover:rotate-2">
                Explore the network
              </Link>
              <span className="hidden -rotate-6 items-center font-hand text-2xl font-bold text-brand-ink sm:flex">
                <Arrow className="h-8 w-10 -scale-x-100 rotate-180" /> takes 2 mins!
              </span>
            </div>
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              {["Free to join", "Open to every kind of creator", "Contact shared only on yes"].map((t) => (
                <span key={t} className="flex items-center gap-1.5">
                  <Check size={14} className="text-brand-ink" /> {t}
                </span>
              ))}
            </p>
          </div>
          <HeroCollage />
        </div>
      </section>

      <section className="relative -rotate-1 border-y-[3px] border-ink bg-ink py-3">
        <div className="group/marquee overflow-hidden">
          <div className="flex w-max animate-marquee gap-4 group-hover/marquee:[animation-play-state:paused]">
            {[...TYPES, ...TYPES].map((t, i) => (
              <div
                key={i}
                aria-hidden={i >= TYPES.length}
                className={`flex shrink-0 items-center gap-3 rounded-full border-2 border-ink ${t.bg} py-1 pr-5 pl-1 ${i % 2 ? "rotate-2" : "-rotate-2"}`}
              >
                <Face who={t.who} size={44} bg="bg-card" />
                <span className="font-semibold whitespace-nowrap">{t.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-6xl flex-col items-center gap-5 px-4 pt-20 pb-6 text-center">
        <Eyebrow>whatever you create, you belong here</Eyebrow>
        <div className="flex max-w-3xl flex-wrap justify-center gap-2">
          {SKILLS.map(([v, l], i) => (
            <span
              key={v}
              className={`rounded-full border-2 border-ink px-4 py-1.5 text-sm font-bold ${["bg-pop-yellow", "bg-pop-sky", "bg-pop-mint", "bg-pop-pink", "bg-pop-lilac"][i % 5]} ${i % 2 ? "rotate-2" : "-rotate-2"}`}
            >
              {l}s
            </span>
          ))}
          {NICHES.filter(([v]) => (POPULAR_NICHES as readonly string[]).includes(v)).map(([v, l], i) => (
            <span
              key={v}
              className={`rounded-full border-2 border-ink bg-card px-4 py-1.5 text-sm font-semibold ${i % 3 === 0 ? "rotate-1" : i % 3 === 1 ? "-rotate-1" : ""}`}
            >
              {l}
            </span>
          ))}
        </div>
      </section>

      <section id="features" className="mx-auto flex w-full max-w-6xl scroll-mt-20 flex-col gap-28 px-4 py-20">
        <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
          <Eyebrow>your creative career</Eyebrow>
          <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">More than a follower count.</h2>
          <p className="max-w-xl text-lg text-muted">Instagram is where people discover your content. Peerpop is where your industry discovers you.</p>
          <Sparks className="absolute -top-2 -left-10 hidden h-10 w-10 animate-spin-slow text-pop-yellow sm:block" />
        </div>
        <Feature
          eyebrow="your profile"
          title="Be known for what you do."
          text="One professional profile for everything you do: your best work, your skills, your Instagram and YouTube, and the projects you've done. So creators and brands can see why they should work with you."
          points={["Your best videos and photos, front and centre", "A Verified badge once Peerpop has checked your numbers", "Skills, niches, languages and projects in one place"]}
          note="real numbers!"
          visual={<ProfileMock />}
        />
        <Feature
          flip
          eyebrow="your people"
          title="Find your kind of people."
          text="Meet creators in your city, your niche and across the industry. Build relationships, not just followers."
          points={["Search by city, niche, skill and language", "Connect with a short note and chat inside Peerpop", "See who viewed your profile"]}
          note="new request!"
          visual={<NetworkKitMock />}
        />
      </section>

      <Suspense fallback={null}>
        <MeetYourIndustry />
      </Suspense>

      <Suspense fallback={null}>
        <SpotlightHome />
      </Suspense>
      <div className="pt-20" aria-hidden />

      <section id="live-collabs" className="mx-auto flex w-full max-w-6xl scroll-mt-24 flex-col gap-10 px-4 pb-24">
        <div className="grid items-end gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="flex flex-col gap-3">
            <Eyebrow>where your network leads</Eyebrow>
            <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">Open your next door.</h2>
            <p className="max-w-xl text-lg leading-relaxed text-muted">
              Creative projects with other creators and paid brand deals, all on Peerpop. Say you&apos;re in with the profile and network you already have.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href={`/login?next=${encodeURIComponent("/collabs")}`} className="btn-primary btn-lg transition hover:-rotate-2">
                See what&apos;s open <ArrowRight size={18} />
              </Link>
              <Link href="/brands/join" className="btn btn-lg border-2 border-ink bg-card shadow-[3px_3px_0_var(--ink)] transition hover:rotate-2">
                Hiring creators? Join as a brand
              </Link>
            </div>
          </div>
          <div className="flex rotate-1 flex-col gap-2 rounded-2xl border-2 border-ink bg-pop-yellow p-5 shadow-[4px_4px_0_var(--ink)]">
            <p className="font-semibold">For brands and agencies</p>
            <p className="text-sm text-ink/80">Post what you need, with the city, niche and audience size you want. Creators say I&apos;m in, you see their profiles and chat on Peerpop.</p>
          </div>
        </div>
        <Suspense fallback={null}>
          <LiveCollabs board />
        </Suspense>
      </section>

      <section id="how-it-works" className="scroll-mt-20 border-y-[3px] border-ink bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-24">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
            <Eyebrow>how it works</Eyebrow>
            <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">From sign-up to your people</h2>
          </div>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <Reveal delay={i * 120} className="h-full">
                  <div
                    className={`flex h-full flex-col gap-3 rounded-2xl border-2 border-ink p-6 shadow-[5px_5px_0_var(--ink)] transition hover:rotate-0 ${s.bg} ${s.tilt}`}
                  >
                    <span className="font-hand text-5xl leading-none font-bold">{i + 1}.</span>
                    <h3 className="text-lg font-semibold">{s.title}</h3>
                    <p className="text-sm leading-relaxed text-ink/75">{s.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="faq" className="mx-auto grid w-full max-w-6xl scroll-mt-20 gap-10 px-4 py-24 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="flex flex-col gap-3">
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">Questions? Answers.</h2>
          <p className="text-muted">
            Anything else? Write to{" "}
            <a href="mailto:hello@peerpop.in" className="font-semibold text-brand-ink hover:underline">
              hello@peerpop.in
            </a>
            .
          </p>
          <div className="relative mt-4 hidden w-52 lg:block" aria-hidden>
            <div className="-rotate-3 overflow-hidden rounded-[1.75rem] border-[3px] border-ink bg-pop-sky shadow-[6px_6px_0_var(--ink)]">
              <Peep who="om" size={208} className="h-auto w-full" />
            </div>
            <Bubble className="-top-4 -right-16 rotate-6">ask away!</Bubble>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-2xl border-2 border-ink bg-card p-5 transition open:shadow-[4px_4px_0_var(--ink)]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown size={18} className="shrink-0 transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* A big moving slogan line before the closing box: plain giant text, unlike the hero's chip marquee. */}
      <div className="overflow-hidden py-6" aria-hidden>
        <div className="flex w-max animate-marquee items-center gap-10 [animation-duration:60s]">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="flex items-center gap-10 text-6xl font-semibold tracking-tight whitespace-nowrap sm:text-8xl">
              <span>Ek reel. Do audience.</span>
              <Star className="h-10 w-10 shrink-0 text-brand sm:h-14 sm:w-14" />
            </span>
          ))}
        </div>
      </div>

      <section className="mx-auto w-full max-w-6xl px-4 pt-6 pb-8">
        <div className="relative overflow-hidden rounded-[2rem] border-[3px] border-ink bg-brand p-8 pb-0 text-ink shadow-[8px_8px_0_var(--ink)] sm:p-14 sm:pb-0">
          <Star className="absolute top-8 right-10 h-10 w-10 animate-spin-slow text-card" aria-hidden />
          <Heart className="absolute top-24 right-36 hidden h-8 w-8 animate-wiggle text-pop-pink sm:block" aria-hidden />
          <div className="relative flex max-w-3xl flex-col gap-5">
            <h2 className="text-5xl leading-[1.02] font-semibold tracking-tight sm:text-7xl">Make your creativity your career.</h2>
            <p className="text-lg font-medium text-ink/80 sm:text-xl">Start with a profile. Build your network. See where it takes you.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/login" className="btn-dark btn-lg transition hover:-rotate-2">
                Join Peerpop <ArrowRight size={18} />
              </Link>
              <Link href="/login" className="btn btn-lg border-2 border-ink bg-white text-ink shadow-[3px_3px_0_var(--ink)] transition hover:rotate-2">
                Sign in
              </Link>
            </div>
          </div>
          <div className="mt-10 flex items-end justify-center gap-1 sm:justify-end" aria-hidden>
            {(["sana", "dev", "riya", "rohan", "isha", "meera"] as Who[]).map((w, i) => (
              <div
                key={w}
                className={`${i % 2 ? "animate-float-slow" : "animate-float"} ${i > 3 ? "hidden sm:block" : ""}`}
                style={{ animationDelay: `${-i * 0.7}s` }}
              >
                <Peep who={w} size={120} className="h-auto w-20 sm:w-28" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
      <SiteFooter />
    </>
  );
}
