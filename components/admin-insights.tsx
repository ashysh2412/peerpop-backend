import Link from "next/link";
import { BackLink } from "@/components/back-link";
import type { Insights, Item } from "@/lib/admin/insights";

function Block({ title, tone, items, empty }: { title: string; tone: "good" | "warn" | "next"; items: Item[]; empty: string }) {
  const border = tone === "good" ? "border-l-emerald-500" : tone === "warn" ? "border-l-amber-500" : "border-l-black";
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">{title}</h2>
      {items.length === 0 && <p className="card p-4 text-sm text-muted">{empty}</p>}
      {items.map((it) => (
        <div key={it.title} className={`card border-l-4 ${border} p-4`}>
          <p className="font-semibold">
            {it.href ? (
              <Link href={it.href} className="hover:underline">
                {it.title}
              </Link>
            ) : (
              it.title
            )}
          </p>
          <p className="mt-1 text-sm text-muted">{it.detail}</p>
        </div>
      ))}
    </section>
  );
}

/** Admin → Insights: the "Working / Stuck / Do this next" summary. */
export function InsightsView({ data }: { data: Insights }) {
  const top = data.steps[0]?.count || 1;

  return (
    <>
      <div>
        <BackLink href="/admin">Admin</BackLink>
        <h1 className="page-title">Insights</h1>
        <p className="mt-1 text-muted">
          Is Peerpop working? The main numbers first, then where people get stuck and what to do. Live, updated every time you open this page. The Peerpop
          account is left out.
        </p>
      </div>

      <section
        className={`card border-l-4 p-4 ${data.verdict.tone === "good" ? "border-l-emerald-500" : data.verdict.tone === "bad" ? "border-l-red-500" : "border-l-amber-500"}`}
      >
        <p className="text-sm text-muted">Are we going in the right direction? (last 7 days vs the 7 before)</p>
        <p className="mt-1 text-lg font-semibold">{data.verdict.text}</p>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {data.tiles.map((t, i) => {
          const diff = t.thisWeek - t.lastWeek;
          return (
            <div key={t.label} className={`card flex flex-col gap-1 p-4 ${i === 0 ? "col-span-2 sm:col-span-3 border-2 border-brand" : ""}`}>
              <p className="text-sm font-semibold">{t.label}</p>
              <p className="flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums">{t.thisWeek}</span>
                <span className="text-sm text-muted">this week</span>
                <span className={`text-sm font-semibold ${diff > 0 ? "text-success" : diff < 0 ? "text-red-600" : "text-muted"}`}>
                  {diff > 0 ? `▲ ${diff}` : diff < 0 ? `▼ ${-diff}` : "same"}
                </span>
              </p>
              <p className="text-xs text-muted">
                Last week {t.lastWeek} · All time {t.allTime}
              </p>
              <p className="text-xs text-muted">{t.hint}</p>
            </div>
          );
        })}
      </section>

      {data.rates.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Do people reply? (all time)</h2>
          <div className="card flex flex-col gap-4 p-4">
            {data.rates.map((r) => (
              <div key={r.label} className="flex flex-col gap-1">
                <div className="flex justify-between gap-3 text-sm">
                  <span>{r.label}</span>
                  <span className="font-semibold tabular-nums">
                    {r.pct}% <span className="font-normal text-muted">({r.answered} of {r.total}, {r.waiting} still waiting)</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-sunken">
                  <div className={`h-2 rounded-full ${r.pct >= 50 ? "bg-emerald-500" : "bg-amber-500"}`} style={{ width: `${Math.max(1, r.pct)}%` }} />
                </div>
              </div>
            ))}
            <p className="text-xs text-muted">Goal: over 50%. A request nobody answers is a creator who stops trying.</p>
          </div>
        </section>
      )}

      <Block title="👉 Do this next" tone="next" items={data.next} empty="Nothing urgent right now." />
      <Block title="⚠️ Stuck" tone="warn" items={data.stuck} empty="No big drop right now." />
      <Block title="✅ Working" tone="good" items={data.working} empty="No results yet." />

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">
          What members ask Peerpop <span className="font-normal text-muted">(last 30 days, {data.questions.total} members wrote)</span>
        </h2>
        {data.questions.groups.length === 0 && <p className="card p-4 text-sm text-muted">No messages to the Peerpop account in the last 30 days.</p>}
        {data.questions.groups.map((g) => (
          <div key={g.key} className="card p-4">
            <p className="font-semibold">
              {g.label}: {g.count}
              {g.unanswered > 0 && <span className="ml-2 text-sm font-normal text-amber-700">{g.unanswered} not replied</span>}
            </p>
            <ul className="mt-1 flex flex-col gap-1 text-sm text-muted">
              {g.examples.map((e, i) => (
                <li key={i}>“{e}”</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">The road to a collab</h2>
        <div className="card flex flex-col gap-2 p-4">
          {data.steps.map((s) => (
            <div key={s.key} className="flex flex-col gap-1">
              <div className="flex justify-between gap-3 text-sm">
                <span>{s.label}</span>
                <span className="font-semibold tabular-nums">
                  {s.count}
                  {s.pctOfAll !== null && <span className="ml-2 font-normal text-muted">{s.pctOfAll}% of members</span>}
                </span>
              </div>
              <div className="h-2 rounded-full bg-sunken">
                <div className="h-2 rounded-full bg-black" style={{ width: `${Math.max(1, Math.round((s.count / top) * 100))}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">This week vs last week</h2>
        <div className="card divide-y divide-line">
          {data.week.map((w) => (
            <div key={w.label} className="flex justify-between gap-3 p-3 text-sm">
              <span>{w.label}</span>
              <span className="tabular-nums">
                <b>{w.thisWeek}</b> <span className="text-muted">vs {w.lastWeek}</span>{" "}
                {w.thisWeek > w.lastWeek ? "⬆️" : w.thisWeek < w.lastWeek ? "⬇️" : ""}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">What profiles are missing</h2>
        <div className="card divide-y divide-line">
          {data.missing.map((m) => (
            <div key={m.label} className="flex justify-between gap-3 p-3 text-sm">
              <span>{m.label}</span>
              <span className="font-semibold tabular-nums">{m.count}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
