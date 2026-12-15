/**
 * Loading placeholders. Each page gets one shaped like the page itself (same columns, same cards,
 * same widths), so nothing jumps around when the real content arrives.
 */

/* ---------- building blocks ---------- */

function Bar({ className = "" }: { className?: string }) {
  return <span className={`block h-3 rounded-full bg-sunken ${className}`} />;
}

function Dot({ size = 40, square = false }: { size?: number; square?: boolean }) {
  return <span className={`block shrink-0 bg-sunken ${square ? "rounded-2xl" : "rounded-full"}`} style={{ width: size, height: size }} />;
}

function Loading({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={`animate-pulse ${className}`} aria-busy="true" aria-label="Loading">
      {children}
    </div>
  );
}

function PageHeader({ button = false }: { button?: boolean }) {
  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="mr-auto flex flex-col gap-3">
        <Bar className="h-8 w-44" />
        <Bar className="h-4 w-72 max-w-[70vw]" />
      </div>
      {button && <span className="h-10 w-36 rounded-full bg-sunken" />}
    </div>
  );
}

function Pills({ count = 3, widths = ["w-20", "w-28", "w-24", "w-32", "w-20"] }: { count?: number; widths?: string[] }) {
  return (
    <div className="flex gap-2 overflow-hidden">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`h-9 shrink-0 rounded-full border border-line bg-card ${widths[i % widths.length]}`} />
      ))}
    </div>
  );
}

function Tabs({ count = 2 }: { count?: number }) {
  return (
    <div className="flex gap-1 self-start rounded-full border border-line bg-card p-1">
      <span className="h-8 w-20 rounded-full bg-sunken" />
      {Array.from({ length: count - 1 }, (_, i) => (
        <span key={i} className="h-8 w-24 rounded-full" />
      ))}
    </div>
  );
}

/** A post in a feed: author, two lines of text, sometimes a photo, then Like / Comment. */
export function PostSkeleton({ photo = false }: { photo?: boolean }) {
  return (
    <div className="card flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <Dot size={44} />
        <span className="flex flex-1 flex-col gap-2">
          <Bar className="w-32" />
          <Bar className="w-20" />
        </span>
      </div>
      <Bar className="w-full" />
      <Bar className="w-4/5" />
      {photo && <span className="aspect-[4/3] w-full rounded-2xl bg-sunken" />}
      <div className="flex gap-3 border-t border-line pt-3">
        <Bar className="h-6 w-16" />
        <Bar className="h-6 w-24" />
      </div>
    </div>
  );
}

function ComposerSkeleton() {
  return (
    <div className="card flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <Dot size={44} />
        <Bar className="h-4 w-1/2" />
      </div>
      <div className="flex items-center gap-4 border-t border-line pt-3">
        <Bar className="h-5 w-20" />
        <Bar className="h-5 w-28" />
        <span className="ml-auto h-10 w-20 rounded-full bg-sunken" />
      </div>
    </div>
  );
}

/** The profile card in the left column on laptops (cover, photo, name, stats, button). */
function ProfileCardSkeleton() {
  return (
    <div className="card flex flex-col items-center overflow-hidden pb-4">
      <span className="h-16 w-full bg-sunken" />
      <span className="-mt-10 block h-20 w-20 rounded-full bg-sunken ring-4 ring-card" />
      <Bar className="mt-3 h-4 w-28" />
      <Bar className="mt-2 w-16" />
      <Bar className="mt-4 w-4/5" />
      <Bar className="mt-2 w-3/5" />
      <div className="mt-4 grid w-full grid-cols-2 border-t border-line pt-3">
        <span className="flex flex-col items-center gap-2"><Bar className="h-4 w-6" /><Bar className="w-16" /></span>
        <span className="flex flex-col items-center gap-2 border-l border-line"><Bar className="h-4 w-6" /><Bar className="w-12" /></span>
      </div>
      <span className="mt-4 h-8 w-[88%] rounded-full border border-line" />
    </div>
  );
}

function RailCardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="card flex flex-col gap-4 p-4">
      <Bar className="h-4 w-32" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Dot size={36} />
          <span className="flex flex-1 flex-col gap-2">
            <Bar className="w-3/4" />
            <Bar className="w-1/2" />
          </span>
        </div>
      ))}
    </div>
  );
}

/** Pages inside the app frame: profile card on the left, the page in the middle, a side panel on the right. */
function ShellSkeleton({ children, right = <RailCardSkeleton /> }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <Loading className="mx-auto grid w-full max-w-[1240px] items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)_280px] lg:gap-5 xl:grid-cols-[260px_minmax(0,1fr)_320px] xl:gap-6">
      <div className="hidden flex-col gap-3 lg:flex">
        <ProfileCardSkeleton />
        <RailCardSkeleton rows={4} />
      </div>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
      <div className="hidden flex-col gap-4 lg:flex">{right}</div>
    </Loading>
  );
}

/* ---------- one per page ---------- */

/** Home: greeting with "Just joined" faces, Feed / Collabs / Brand Collabs tabs, the post box, then posts. */
export function HomeSkeleton() {
  return (
    <ShellSkeleton
      right={
        <>
          <RailCardSkeleton />
          <RailCardSkeleton rows={4} />
        </>
      }
    >
      <div className="card flex flex-col gap-4 p-5">
        <Bar className="h-6 w-40" />
        <Bar className="w-64 max-w-full" />
        <div className="flex gap-4 overflow-hidden border-t border-line pt-4">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} className="flex flex-col items-center gap-2">
              <Dot size={60} />
              <Bar className="w-10" />
            </span>
          ))}
        </div>
      </div>
      <div className="flex gap-1 rounded-full border border-line bg-card p-1">
        <span className="h-8 flex-1 rounded-full bg-sunken" />
        <span className="h-8 flex-1 rounded-full" />
        <span className="h-8 flex-1 rounded-full" />
      </div>
      <ComposerSkeleton />
      <PostSkeleton photo />
      <PostSkeleton />
    </ShellSkeleton>
  );
}

/** Find creators: search box, filter pills, and the photo cards grid. */
export function CreatorsSkeleton() {
  return (
    <Loading className="mx-auto flex w-full max-w-[1240px] flex-col gap-5">
      <PageHeader />
      <span className="h-14 w-full rounded-full border border-line bg-card" />
      <Pills count={5} />
      <Bar className="w-24" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="card flex flex-col overflow-hidden">
            <span className="aspect-[4/5] w-full bg-sunken" />
            <div className="flex flex-col gap-3 p-3 sm:p-4">
              <Bar className="w-2/3" />
              <span className="h-8 w-full rounded-full bg-sunken" />
            </div>
          </div>
        ))}
      </div>
    </Loading>
  );
}

function CollabCardSkeleton() {
  return (
    <div className="card flex flex-col gap-3 p-5">
      <div className="flex items-center gap-2.5">
        <Dot size={36} />
        <Bar className="w-40" />
      </div>
      <Bar className="h-5 w-4/5" />
      <Bar className="w-full" />
      <Bar className="w-2/3" />
      <div className="flex gap-1.5">
        <span className="h-7 w-28 rounded-full border border-line" />
        <span className="h-7 w-16 rounded-full bg-sunken" />
      </div>
      <div className="flex items-center gap-4 border-t border-line pt-3">
        <Bar className="w-16" />
        <Bar className="w-24" />
        <Bar className="ml-auto w-12" />
      </div>
    </div>
  );
}

/** Collabs: header with Post a collab, Browse / My collabs, filter pills, collab cards. */
export function CollabsSkeleton() {
  return (
    <Loading className="mx-auto flex w-full max-w-[1240px] flex-col gap-5">
      <PageHeader button />
      <Tabs />
      <Pills count={3} />
      <Bar className="w-24" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <CollabCardSkeleton key={i} />
        ))}
      </div>
    </Loading>
  );
}

/** Groups: header with Start a group, tabs and search, group cards with covers. */
export function GroupsSkeleton() {
  return (
    <Loading className="mx-auto flex w-full max-w-[1240px] flex-col gap-6">
      <PageHeader button />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Tabs count={3} />
        <span className="h-10 w-full rounded-full border border-line bg-card sm:ml-auto sm:w-96" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="card flex flex-col overflow-hidden">
            <span className="h-14 bg-sunken sm:h-16" />
            <div className="flex flex-col gap-3 px-5 pb-5">
              <span className="-mt-7 block h-14 w-14 rounded-2xl bg-sunken ring-4 ring-card" />
              <Bar className="h-5 w-2/3" />
              <Bar className="w-1/3" />
              <Bar className="w-full" />
              <div className="flex items-center gap-3 border-t border-line pt-3">
                <span className="flex -space-x-2">
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="h-[26px] w-[26px] rounded-full bg-sunken ring-2 ring-card" />
                  ))}
                </span>
                <Bar className="w-20" />
                <Bar className="ml-auto h-8 w-16" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </Loading>
  );
}

/** One group: back link, cover header, Posts / Members tabs, post box, posts; About and Members on the right. */
export function GroupSkeleton() {
  return (
    <ShellSkeleton
      right={
        <>
          <div className="card flex flex-col gap-3 p-4">
            <Bar className="h-4 w-16" />
            <Bar className="w-full" />
            <Bar className="w-3/4" />
          </div>
          <RailCardSkeleton rows={4} />
        </>
      }
    >
      <Bar className="w-24" />
      <div className="card flex flex-col overflow-hidden pb-5">
        <span className="h-20 bg-sunken" />
        <span className="-mt-10 ml-5 block h-16 w-16 rounded-2xl bg-sunken ring-4 ring-card" />
        <Bar className="mx-5 mt-4 h-7 w-56" />
        <Bar className="mx-5 mt-3 w-28" />
      </div>
      <Tabs />
      <ComposerSkeleton />
      <PostSkeleton />
      <PostSkeleton />
    </ShellSkeleton>
  );
}

/** One collab: back link, the collab (status, big title, author, roles, facts), then the reply panel. */
export function CollabSkeleton() {
  return (
    <ShellSkeleton>
      <Bar className="w-24" />
      <div className="card flex flex-col gap-5 p-5 sm:p-7">
        <Bar className="w-24" />
        <Bar className="h-8 w-4/5" />
        <div className="flex items-center gap-3">
          <Dot size={40} />
          <span className="flex flex-1 flex-col gap-2">
            <Bar className="w-28" />
            <Bar className="w-20" />
          </span>
          <span className="h-8 w-24 rounded-full border border-line" />
        </div>
        <Bar className="w-full" />
        <Bar className="w-3/4" />
        <div className="flex gap-2">
          <span className="h-7 w-24 rounded-full border border-line" />
          <span className="h-7 w-28 rounded-full border border-line" />
        </div>
        <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <span key={i} className="flex items-center gap-3">
              <Dot size={36} />
              <span className="flex flex-1 flex-col gap-2">
                <Bar className="w-12" />
                <Bar className="w-20" />
              </span>
            </span>
          ))}
        </div>
      </div>
      <div className="card flex flex-col gap-3 p-5 sm:p-6">
        <Bar className="h-5 w-40" />
        <span className="h-20 w-full rounded-xl bg-sunken" />
      </div>
    </ShellSkeleton>
  );
}

/** One post on its own page: back link, the post, then its comments. */
export function PostPageSkeleton() {
  return (
    <ShellSkeleton>
      <Bar className="w-24" />
      <PostSkeleton photo />
      <div className="card flex flex-col gap-4 p-5">
        <Bar className="h-4 w-28" />
        <span className="h-16 w-full rounded-xl bg-sunken" />
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-3">
            <Dot size={32} />
            <span className="h-14 flex-1 rounded-2xl bg-sunken" />
          </div>
        ))}
      </div>
    </ShellSkeleton>
  );
}

/** A creator's profile: big profile card on the left, work and posts in the middle, a side panel. */
export function ProfileSkeleton() {
  const panel = (rows: string[]) => (
    <div className="card flex flex-col gap-3 p-5">
      <Bar className="h-5 w-24" />
      {rows.map((w, i) => (
        <Bar key={i} className={w} />
      ))}
    </div>
  );
  return (
    <Loading className="mx-auto flex w-full max-w-[1120px] flex-col gap-5">
      {/* Header: thin cover, photo beside the name, details and bio; buttons and stats on the right. */}
      <div className="card overflow-hidden">
        <span className="block h-16 bg-sunken sm:h-20" />
        <div className="flex flex-col gap-4 px-5 pb-5 sm:px-6 md:flex-row md:gap-8">
          <div className="min-w-0 flex-1">
            <div className="-mt-10 flex items-end gap-4">
              <span className="block h-24 w-24 shrink-0 rounded-full bg-sunken ring-4 ring-card" />
              <span className="flex flex-col gap-2 pb-1">
                <Bar className="h-6 w-40" />
                <Bar className="w-28" />
              </span>
            </div>
            <div className="mt-4 flex flex-col gap-2.5">
              <Bar className="w-56" />
              <Bar className="w-full max-w-lg" />
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-3 md:items-end md:pt-4">
            <span className="h-10 w-40 rounded-full border border-line" />
            <span className="h-16 w-full rounded-xl border border-line md:w-[320px]" />
          </div>
        </div>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-5 lg:col-start-2 lg:row-start-1">
          {panel(["w-3/4", "w-1/2", "w-2/3"])}
          {panel(["w-4/5", "w-3/5"])}
        </div>
        <div className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-1">
          <div className="card flex flex-col gap-4 p-5">
            <Bar className="h-5 w-20" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <span key={i} className={`${i === 2 ? "hidden sm:block" : ""} aspect-video rounded-xl bg-sunken`} />
              ))}
            </div>
          </div>
          {panel(["w-full", "w-2/3", "w-full", "w-1/2"])}
        </div>
      </div>
    </Loading>
  );
}

function InboxListSkeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`card flex flex-col overflow-hidden lg:h-[calc(100dvh-150px)] ${className}`}>
      <div className="border-b border-line p-4">
        <Bar className="h-5 w-28" />
        <span className="mt-3 block h-10 w-full rounded-full bg-sunken" />
      </div>
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <Dot size={44} />
          <span className="flex flex-1 flex-col gap-2">
            <Bar className="w-1/3" />
            <Bar className="w-2/3" />
          </span>
          <Bar className="w-8" />
        </div>
      ))}
    </div>
  );
}

/** Messages: the chat list, and the "pick a chat" panel beside it on laptops. */
export function InboxSkeleton() {
  return (
    <Loading className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
      <InboxListSkeleton />
      <div className="card hidden flex-col items-center justify-center gap-4 lg:flex lg:h-[calc(100dvh-150px)]">
        <Dot size={56} />
        <Bar className="h-4 w-48" />
        <Bar className="w-64" />
      </div>
    </Loading>
  );
}

/** One chat: the chat list beside it on laptops; the conversation with bubbles on both sides and a message box. */
export function ChatSkeleton() {
  const bubbles = [
    ["self-start", "w-48"],
    ["self-start", "w-64"],
    ["self-end", "w-40"],
    ["self-start", "w-56"],
    ["self-end", "w-72"],
    ["self-end", "w-32"],
  ];
  return (
    <Loading className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
      <InboxListSkeleton className="hidden lg:flex" />
      <div className="card flex h-[calc(100dvh-210px)] min-h-[420px] flex-col overflow-hidden md:h-[calc(100dvh-150px)]">
        <div className="flex items-center gap-3 border-b border-line p-4">
          <Dot size={40} />
          <span className="flex flex-col gap-2">
            <Bar className="w-32" />
            <Bar className="w-20" />
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-end gap-2 p-4">
          {bubbles.map(([side, width], i) => (
            <span key={i} className={`h-9 max-w-[80%] rounded-2xl ${side} ${width} ${side === "self-end" ? "bg-ink/10" : "bg-sunken"}`} />
          ))}
        </div>
        <div className="flex items-center gap-2 border-t border-line p-3">
          <span className="h-11 flex-1 rounded-full bg-sunken" />
          <span className="h-11 w-11 rounded-full bg-sunken" />
        </div>
      </div>
    </Loading>
  );
}

/** Network and notifications: a title, tabs, and a list of people or updates, inside the app frame. */
export function ListPageSkeleton({ tabs = true }: { tabs?: boolean }) {
  return (
    <ShellSkeleton>
      <div className="flex flex-col gap-3">
        <Bar className="h-8 w-40" />
        <Bar className="h-4 w-64 max-w-full" />
      </div>
      {tabs && <Tabs count={3} />}
      <div className="card divide-y divide-line overflow-hidden">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Dot size={44} />
            <span className="flex flex-1 flex-col gap-2">
              <Bar className="w-1/3" />
              <Bar className="w-1/2" />
            </span>
            <span className="h-8 w-20 rounded-full border border-line" />
          </div>
        ))}
      </div>
    </ShellSkeleton>
  );
}

/** My network: the contact list (search, tabs, rows) with suggestions on the right; no profile column. */
export function NetworkSkeleton() {
  return (
    <Loading className="mx-auto grid w-full max-w-[1240px] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <Bar className="h-6 w-36" />
          <span className="h-11 rounded-full bg-sunken" />
          <Pills count={3} />
        </div>
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Dot size={48} />
            <span className="flex flex-1 flex-col gap-2">
              <Bar className="w-1/3" />
              <Bar className="w-1/2" />
            </span>
          </div>
        ))}
      </div>
      <div className="hidden lg:block">
        <RailCardSkeleton rows={6} />
      </div>
    </Loading>
  );
}

/** Settings: grouped menu on the left, the title, then section cards with an icon and a form. */
export function SettingsSkeleton() {
  const card = (fields: number) => (
    <div className="card flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="h-10 w-10 rounded-xl bg-sunken" />
        <span className="flex flex-col gap-2 pt-1">
          <Bar className="h-5 w-32" />
          <Bar className="w-56" />
        </span>
      </div>
      {Array.from({ length: fields }, (_, i) => (
        <span key={i} className="flex flex-col gap-2">
          <Bar className="w-20" />
          <span className="h-11 rounded-xl border border-line" />
        </span>
      ))}
    </div>
  );
  return (
    <Loading className="mx-auto grid w-full max-w-[1100px] grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
      <div className="hidden flex-col gap-3 lg:flex">
        {[3, 2, 4].map((n, g) => (
          <div key={g} className="flex flex-col gap-3 px-3 pb-2">
            <Bar className="w-16" />
            {Array.from({ length: n }, (_, i) => (
              <Bar key={i} className="w-28" />
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-6">
        <span className="flex flex-col gap-2">
          <Bar className="h-8 w-48" />
          <Bar className="w-72 max-w-full" />
        </span>
        {card(1)}
        {card(3)}
      </div>
    </Loading>
  );
}

/* ---------- generic, for admin and small pages ---------- */

/** A list of rows inside one card. */
export function RowsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Loading className="mx-auto flex w-full max-w-[640px] flex-col gap-4">
      <Bar className="h-8 w-40" />
      <div className="card divide-y divide-line overflow-hidden">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Dot size={40} />
            <span className="flex flex-1 flex-col gap-2">
              <Bar className="w-1/3" />
              <Bar className="w-1/2" />
            </span>
            <span className="h-8 w-20 rounded-full bg-sunken" />
          </div>
        ))}
      </div>
    </Loading>
  );
}

/** A narrow column of cards. */
export function CardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <Loading className="mx-auto flex w-full max-w-[640px] flex-col gap-4">
      {Array.from({ length: count }, (_, i) => (
        <PostSkeleton key={i} />
      ))}
    </Loading>
  );
}

/** Kept for older callers: same as the Creators grid. */
export const GridSkeleton = CreatorsSkeleton;
