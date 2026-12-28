import { ArrowRight, BadgeCheck, BriefcaseBusiness, Check, ChevronDown, ChevronRight, Clock, Eye, Lock, MapPin, MessageCircle, UserPlus, Users } from "lucide-react";
import { InstagramIcon, YouTubeIcon } from "@/components/brand-icons";
import { CollabIcon } from "@/components/brand-icons";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { SpotlightHome } from "@/components/spotlight-home";
import { LiveCollabs } from "@/components/live-collabs";
import { MeetYourIndustry } from "@/components/meet-your-industry";
import { WebsiteNews } from "@/components/website-news";
import { Arrow, Heart, Scribble, Sparks, Squiggle, Star, Zigzag } from "@/components/doodles";
import { Reveal } from "@/components/reveal";
import { SiteFooter } from "@/components/site-footer";
import { NICHES, POPULAR_NICHES, SKILLS } from "@/lib/catalog";

// The characters in /public/characters are Open Peeps by Pablo Stanley (CC0), drawn with DiceBear.
// Names and numbers on this page are made-up examples, not real accounts.
type Who = "riya" | "arjun" | "sana" | "kabir" | "neha" | "om" | "isha" | "rohan" | "dev" | "meera" | "riya-tired" | "riya-asleep" | "kabir-smile";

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
        {["Anchor", "Food stylist", "Scriptwriter"].map((s, i) => (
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
            <Peep who={(["arjun", "isha", "kabir-smile"] as Who[])[i]} size={90} className="h-auto w-full" />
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
        <Face who="kabir-smile" size={44} bg="bg-pop-mint" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">An editor, 10 min away</p>
          <p className="truncate text-xs text-muted">&ldquo;I edit food reels. Chai and a plan?&rdquo;</p>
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

/** The trouble: an editing screen at 1 a.m. */
function NightMock() {
  return (
    <div className="relative mx-auto w-full max-w-md pt-10" aria-hidden>
      <span className="absolute top-0 right-4 h-16 w-16 rounded-full shadow-[inset_-14px_-6px_0_0_var(--brand)]" />
      <Star className="absolute top-2 left-6 h-6 w-6 text-brand" />
      <Sparks className="absolute top-14 right-28 h-6 w-6 text-white/70" />
      <div className="rounded-2xl border-2 border-white/80 bg-[#1c1c1c] p-4 shadow-[6px_6px_0_var(--brand)]">
        <div className="flex items-center gap-1.5 pb-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 truncate font-mono text-xs text-white/60">final_v7_REAL_final.mp4</span>
        </div>
        <div className="flex aspect-video items-end justify-center overflow-hidden rounded-lg bg-pop-yellow">
          <Peep who="riya-tired" size={170} className="h-[90%] w-auto" />
        </div>
        <div className="relative mt-3 flex flex-col gap-1.5">
          <div className="flex gap-1"><span className="h-3 w-1/3 rounded bg-pop-sky" /><span className="h-3 w-1/4 rounded bg-pop-sky/70" /><span className="h-3 w-1/3 rounded bg-pop-sky" /></div>
          <div className="flex gap-1"><span className="h-3 w-1/5 rounded bg-pop-pink" /><span className="h-3 w-1/2 rounded bg-pop-pink/70" /></div>
          <div className="flex gap-1"><span className="h-3 w-2/3 rounded bg-pop-mint/80" /></div>
          <span className="absolute -top-1 bottom-[-4px] left-[58%] w-0.5 bg-[#ff5f57]" />
        </div>
        <div className="mt-4 flex items-center gap-3 text-xs text-white/70">
          <span>Exporting…</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"><span className="block h-full w-[23%] rounded-full bg-brand" /></span>
          <span>23%</span>
        </div>
      </div>
      <Bubble className="-bottom-5 -left-2 -rotate-3 text-ink sm:-left-8">one more export… 😴</Bubble>
    </div>
  );
}

/** Scene 3: the two of them on a shoot. */
function ShootMock() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-6 rounded-t-xl border-2 border-ink bg-[repeating-linear-gradient(135deg,var(--ink)_0_14px,#fff_14px_28px)]" />
      <div className="-mt-4 flex flex-col gap-4 rounded-b-2xl border-2 border-t-0 border-ink bg-card p-5">
        <span className="flex items-center gap-1.5 self-start rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">
          <CollabIcon size={13} /> Creative Project
        </span>
        <p className="text-xl leading-snug font-semibold tracking-[-0.02em]">Street food reel, Sunday morning</p>
        <div className="flex items-end justify-center gap-4">
          {([["riya", "bg-pop-yellow", "Food creator"], ["kabir-smile", "bg-pop-mint", "Editor"]] as [Who, string, string][]).map(([w, bg, role]) => (
            <div key={w} className="flex flex-col items-center gap-2">
              <span className={`overflow-hidden rounded-2xl border-2 border-ink ${bg}`}>
                <Peep who={w} size={120} className="h-auto w-28" />
              </span>
              <span className="rounded-full border-2 border-ink bg-card px-2.5 py-0.5 text-xs font-bold">{role}</span>
            </div>
          ))}
        </div>
        <p className="flex items-center justify-center gap-1.5 text-sm font-semibold">
          <Check size={16} strokeWidth={3} className="text-[#16a34a]" /> Both said I&apos;m in
        </p>
      </div>
    </div>
  );
}

/** Scene 4: asleep by 11, the edit done by someone else. */
function SleepMock() {
  return (
    <div className="relative flex flex-col items-center gap-4 rounded-2xl bg-[#1c1c1c] p-6 text-white">
      <span className="absolute top-5 right-6 h-10 w-10 rounded-full shadow-[inset_-9px_-4px_0_0_var(--brand)]" aria-hidden />
      <p className="flex items-center gap-2 font-hand text-4xl font-bold text-brand"><Clock size={26} /> 10:58 p.m.</p>
      <div className="relative">
        <span className="flex items-end justify-center overflow-hidden rounded-full border-2 border-white/80 bg-pop-lilac">
          <Peep who="riya-asleep" size={140} className="h-auto w-32" />
        </span>
        <span className="absolute -top-2 -right-8 font-hand text-3xl font-bold text-white/80">z z z</span>
      </div>
      <div className="flex w-full items-center gap-3 rounded-2xl border-2 border-ink bg-card p-3 text-ink">
        <Face who="kabir-smile" size={40} bg="bg-pop-mint" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-xs font-semibold text-muted"><MessageCircle size={12} /> Peerpop chat</p>
          <p className="text-sm font-semibold">Final cut is done ✓ Sleep, I&apos;ll send it.</p>
        </div>
      </div>
    </div>
  );
}

/** The brand side of the story: a brand posts, creators who fit say I'm in. */
function BrandSceneMock() {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border-2 border-ink bg-card p-5">
      <span className="flex items-center gap-1.5 self-start rounded-full bg-brand px-3 py-1 text-xs font-bold">
        <BriefcaseBusiness size={13} /> Brand Deal
      </span>
      <p className="text-xl leading-snug font-semibold tracking-[-0.02em]">5 food creators for a snack launch</p>
      <div className="flex flex-wrap gap-1.5">
        {["Mumbai", "Food", "10K+ followers", "Paid", "By Friday"].map((c) => (
          <span key={c} className="rounded-full border-2 border-ink bg-card px-3 py-0.5 text-xs font-bold">{c}</span>
        ))}
      </div>
      <div className="flex items-center justify-between border-t-2 border-dashed border-ink/30 pt-3">
        <div className="flex -space-x-3">
          {(["riya", "meera", "rohan", "sana", "dev"] as Who[]).map((w, i) => (
            <Face key={w} who={w} size={38} bg={["bg-pop-yellow", "bg-pop-sky", "bg-pop-mint", "bg-pop-pink", "bg-pop-lilac"][i]} />
          ))}
        </div>
        <span className="text-sm font-bold">5 said I&apos;m in</span>
      </div>
    </div>
  );
}

/** One moment of the story: a time stamp, a short line, and what it looks like on Peerpop. */
function StoryScene({ n, time, title, visual, flip = false }: { n: number; time: string; title: string; visual: ReactNode; flip?: boolean }) {
  return (
    <li className="relative grid grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-2 lg:gap-20">
      <span className="absolute top-1/2 left-1/2 hidden h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink bg-brand lg:block" aria-hidden />
      <Reveal from={flip ? "right" : "left"} className={`flex flex-col gap-3 ${flip ? "lg:order-2" : "lg:items-end lg:text-right"}`}>
        <span className="font-hand text-2xl font-bold text-brand-ink">scene {n}</span>
        <span className="flex w-fit items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-sm font-semibold text-brand">
          <Clock size={14} /> {time}
        </span>
        <h3 className="max-w-md text-[28px] leading-[1.12] font-bold tracking-[-0.03em] sm:text-[36px]">{title}</h3>
      </Reveal>
      <Reveal from={flip ? "left" : "right"} delay={120} className={flip ? "lg:order-1" : ""}>
        <div className="relative" aria-hidden>
          <div className={`absolute inset-0 rounded-[2rem] border-2 border-ink ${flip ? "rotate-2 bg-pop-yellow" : "-rotate-2 bg-pop-lilac"}`} />
          <div className="relative rounded-[2rem] border-2 border-ink bg-card p-5 sm:p-7">{visual}</div>
        </div>
      </Reveal>
    </li>
  );
}

/** Earlier "1 a.m." trouble scene, kept so it can come back easily. Not shown right now. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function OneAmSection() {
  return (
    <>
      {/* The trouble. */}
      <section className="scroll-mt-20 border-y-[3px] border-ink bg-ink text-white">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-14 px-4 py-24 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <p className="font-hand text-3xl font-bold text-white/70">sound familiar?</p>
            <p className="text-7xl leading-none font-bold tracking-[-0.05em] text-brand sm:text-8xl">1:07 a.m.</p>
            <h2 className="text-[38px] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[52px]">Still editing. Still alone.</h2>
            <p className="max-w-md text-lg text-white/70">You shot it, edited it, wrote it and posted it. Every part, by yourself.</p>
          </div>
          <NightMock />
        </div>
      </section>

    </>
  );
}

const ASKS: { role: string; quote: string; who: Who; bg: string }[] = [
  { role: "The content creator", quote: "I've got a great reel idea. Who do I shoot it with?", who: "riya", bg: "bg-pop-yellow" },
  { role: "The video editor", quote: "I've got the skills. How do I find people who need them?", who: "kabir-smile", bg: "bg-pop-pink" },
  { role: "The photographer", quote: "I've planned a shoot. Where do I find a model?", who: "sana", bg: "bg-pop-sky" },
  { role: "The musician", quote: "My song is ready. Who can help me make the video?", who: "arjun", bg: "bg-pop-lilac" },
];

/** The messy sticker collage in the hero. */
function HeroCollage() {
  const cards: { who: Who; bg: string; pos: string; size: number; anim: string }[] = [
    { who: "riya", bg: "bg-pop-yellow", pos: "left-[22%] top-[8%] w-[48%] -rotate-6", size: 220, anim: "animate-float" },
    { who: "arjun", bg: "bg-pop-sky", pos: "left-0 top-[46%] w-[36%] rotate-6", size: 170, anim: "animate-float-slow [animation-delay:-2s]" },
    { who: "kabir-smile", bg: "bg-pop-mint", pos: "right-0 top-[38%] w-[38%] -rotate-3", size: 180, anim: "animate-float [animation-delay:-4s]" },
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
      <Bubble className="top-[30%] right-[-4%] rotate-6">editor nearby? 👀</Bubble>
      <span className="absolute right-[18%] bottom-[22%] flex rotate-6 items-center gap-1 rounded-full border-2 border-ink bg-card px-3 py-1 text-xs font-bold shadow-[3px_3px_0_var(--ink)]">
        <Users size={14} className="text-brand-ink" /> 128K followers
      </span>
    </div>
  );
}

// Signed-in visitors are sent to /home by proxy.ts, so this page stays static.
/** Sections the owner took off the homepage on 25 Dec (story scenes, brand scene, FAQ, slogan line). Kept so they can come back. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function ParkedSections() {
  return (
    <>
      {/* What changes: one imagined creator's week, scene by scene. */}
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-24">
        <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
          <Eyebrow>now picture this</Eyebrow>
          <h2 className="text-[38px] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[52px]">One creator. One week on Peerpop.</h2>
          <p className="text-sm text-muted">An imagined story, to show how Peerpop works.</p>
          <Sparks className="absolute -top-2 -left-10 hidden h-10 w-10 animate-spin-slow text-pop-yellow sm:block" />
        </div>
        <ol className="relative flex flex-col gap-20 lg:before:absolute lg:before:top-0 lg:before:bottom-0 lg:before:left-1/2 lg:before:border-l-[3px] lg:before:border-dashed lg:before:border-ink/25">
          <StoryScene n={1} time="Monday, 7:00 p.m." title="She puts her work where the right people can see it." visual={<ProfileMock />} />
          <StoryScene n={2} flip time="Monday, 7:20 p.m." title="An editor ten minutes away says hi." visual={<NetworkKitMock />} />
          <StoryScene n={3} time="Sunday, 10:00 a.m." title="They shoot together." visual={<ShootMock />} />
          <StoryScene n={4} flip time="Sunday, 10:58 p.m." title="Tonight, she's asleep by 11." visual={<SleepMock />} />
        </ol>
      </section>
      {/* The brand side of the story. */}
      <section className="border-y-[3px] border-ink bg-pop-yellow">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 py-24 lg:grid-cols-2">
          <div className="flex flex-col items-start gap-4">
            <p className="font-hand text-2xl font-bold">meanwhile, in Mumbai…</p>
            <h2 className="text-[38px] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[52px]">A brand needs five food creators by Friday.</h2>
            <p className="max-w-md text-lg text-ink/75">They post it on Peerpop. Creators who fit say I&apos;m in. The whole chat stays on Peerpop.</p>
            <Link href="/brands/join" className="btn-dark btn-lg transition hover:-rotate-2">
              Hiring creators? Join as a brand <ArrowRight size={18} />
            </Link>
          </div>
          <div className="relative" aria-hidden>
            <div className="absolute inset-0 rotate-2 rounded-[2rem] border-2 border-ink bg-card" />
            <div className="relative -rotate-1 rounded-[2rem] border-2 border-ink bg-pop-sky p-5 sm:p-7">
              <BrandSceneMock />
            </div>
          </div>
        </div>
      </section>
      <section id="faq" className="mx-auto grid w-full max-w-6xl scroll-mt-20 gap-10 px-4 py-24 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="flex flex-col gap-3">
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="text-[38px] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[52px]">Questions? Answers.</h2>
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
            <span key={i} className="flex items-center gap-10 text-6xl font-bold tracking-[-0.045em] whitespace-nowrap sm:text-8xl">
              <span>Ek reel. Do audience.</span>
              <Star className="h-10 w-10 shrink-0 text-brand sm:h-14 sm:w-14" />
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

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
            <h1 className="text-[52px] leading-[0.98] font-bold tracking-[-0.04em] sm:text-[80px]">
              Your talent. Your people.{" "}
              <span className="relative inline-block">
                <span className="animate-shimmer bg-[linear-gradient(90deg,var(--grad-1),var(--grad-2),var(--grad-3),var(--grad-2),var(--grad-1))] bg-[length:200%_auto] bg-clip-text text-transparent">
                  Your future.
                </span>
                <Squiggle className="absolute -bottom-3 left-0 h-4 w-full text-pop-yellow" />
                <Star className="absolute -top-4 -right-7 h-8 w-8 animate-spin-slow text-pop-pink" />
              </span>
            </h1>
            <div className="flex max-w-xl flex-col gap-3">
              <p className="text-[20px] leading-[1.35] font-semibold tracking-[-0.018em] text-ink sm:text-[22px]">Somewhere, there&apos;s a creator looking for someone just like you.</p>
              <p className="text-[17px] leading-[1.6] text-muted sm:text-lg">Meet fellow creators, work on new ideas, reach new audiences and discover opportunities together.</p>
            </div>
            <div className="relative flex flex-wrap items-center gap-3">
              <Link href="/signup" className="btn-primary btn-lg transition hover:-rotate-2">
                Find your people <ArrowRight size={18} />
              </Link>
              <Link href="/creators" className="btn btn-lg border-2 border-ink bg-card shadow-[3px_3px_0_var(--ink)] transition hover:rotate-2">
                Explore the network
              </Link>
              <span className="hidden -rotate-6 items-center font-hand text-2xl font-bold text-brand-ink sm:flex">
                <Arrow className="h-8 w-10 -scale-x-100 rotate-180" /> takes 2 mins!
              </span>
            </div>
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              {["Free to join", "Every kind of creator is welcome"].map((t) => (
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

      <section className="mx-auto flex w-full max-w-6xl flex-col items-center gap-5 px-4 pt-12 pb-6 text-center sm:pt-20">
        <h2 className="font-hand text-[40px] leading-none font-bold text-brand-ink sm:text-6xl">whatever you create, you belong here</h2>
        <p className="max-w-xl text-[17px] leading-[1.6] text-muted sm:text-lg">In front of the camera or behind it. Just starting out or already established.</p>
        <div className="flex max-w-3xl flex-wrap justify-center gap-1.5 pt-2 sm:gap-2">
          {SKILLS.map(([v, l], i) => (
            <span
              key={v}
              className={`rounded-full border-2 border-ink px-3 py-1 text-[13px] font-bold sm:px-4 sm:py-1.5 sm:text-sm ${["bg-pop-yellow", "bg-pop-sky", "bg-pop-mint", "bg-pop-pink", "bg-pop-lilac"][i % 5]} ${i % 2 ? "rotate-2" : "-rotate-2"}`}
            >
              {l}s
            </span>
          ))}
          {NICHES.filter(([v]) => (POPULAR_NICHES as readonly string[]).includes(v)).map(([v, l], i) => (
            <span
              key={v}
              className={`rounded-full border-2 border-ink bg-card px-3 py-1 text-[13px] font-semibold sm:px-4 sm:py-1.5 sm:text-sm ${i % 3 === 0 ? "rotate-1" : i % 3 === 1 ? "-rotate-1" : ""}`}
            >
              {l}
            </span>
          ))}
        </div>
        <p className="pt-2 text-xl font-semibold tracking-[-0.02em]">Different talents. One creative world.</p>
      </section>

      {/* The trouble: four creators, one missing connection. */}
      <section id="features" className="mx-auto flex w-full max-w-6xl scroll-mt-20 flex-col items-center gap-10 px-4 py-20 sm:py-24">
        <h2 className="max-w-3xl text-center text-[34px] leading-[1.08] font-bold tracking-[-0.035em] sm:text-[52px]">
          Finding the right people shouldn&apos;t be the hardest part of creating.
        </h2>
        <ul className="grid w-full max-w-4xl grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 sm:gap-5">
          {ASKS.map((a, i) => (
            <li key={a.role}>
              <Reveal delay={i * 100} className="h-full">
                <div className={`flex h-full items-start gap-4 rounded-2xl border-2 border-ink p-5 shadow-[4px_4px_0_var(--ink)] sm:p-6 ${a.bg} ${i % 2 ? "sm:rotate-1" : "sm:-rotate-1"}`}>
                  <Face who={a.who} size={64} bg="bg-card" />
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <p className="text-sm font-semibold text-ink/70">{a.role}</p>
                    <p className="text-[19px] leading-[1.35] font-semibold tracking-[-0.015em] sm:text-[21px]">&ldquo;{a.quote}&rdquo;</p>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
        <p className="text-center text-xl font-semibold tracking-[-0.02em] sm:text-2xl">
          Different talents. Different dreams. <span className="bg-[linear-gradient(transparent_58%,var(--pop-yellow)_58%)] px-1">One missing connection.</span>
        </p>
      </section>



      <section id="live-collabs" className="mx-auto flex w-full max-w-6xl scroll-mt-24 flex-col gap-10 px-4 pt-4 pb-20 sm:pb-24">
        <div className="flex flex-col items-start gap-3">
          <Eyebrow>your turn</Eyebrow>
          <h2 className="text-[38px] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[52px]">Find your next project.</h2>
          <p className="max-w-xl text-[17px] leading-[1.6] text-muted sm:text-lg">Real projects creators have posted on Peerpop, open right now.</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href={`/login?next=${encodeURIComponent("/collabs")}`} className="btn-primary btn-lg transition hover:-rotate-2">
              See what&apos;s open <ArrowRight size={18} />
            </Link>
            <Link href="/brands/join" className="text-sm font-semibold underline decoration-2 underline-offset-4 hover:decoration-brand">
              Hiring creators? Join as a brand
            </Link>
          </div>
        </div>
        <Suspense fallback={null}>
          <LiveCollabs header={false} more={false} />
        </Suspense>
      </section>

      <Suspense fallback={null}>
        <MeetYourIndustry />
      </Suspense>

      <Suspense fallback={null}>
        <WebsiteNews />
      </Suspense>

      <Suspense fallback={null}>
        <SpotlightHome />
      </Suspense>
      <div className="pt-20" aria-hidden />

      <section className="mx-auto w-full max-w-6xl px-4 pt-6 pb-8">
        <div className="relative overflow-hidden rounded-[2rem] border-[3px] border-ink bg-brand p-8 pb-0 text-ink shadow-[8px_8px_0_var(--ink)] sm:p-14 sm:pb-0">
          <Star className="absolute top-3 right-3 h-7 w-7 animate-spin-slow text-card sm:top-8 sm:right-10 sm:h-10 sm:w-10" aria-hidden />
          <Heart className="absolute top-24 right-36 hidden h-8 w-8 animate-wiggle text-pop-pink sm:block" aria-hidden />
          <div className="relative flex max-w-3xl flex-col gap-5">
            <h2 className="text-[52px] leading-[0.98] font-bold tracking-[-0.04em] sm:text-[80px]">Make your creativity your career.</h2>
            <p className="text-lg font-medium text-ink/80 sm:text-xl">Start with a profile. Build your network. See where it takes you.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup" className="btn-dark btn-lg transition hover:-rotate-2">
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
