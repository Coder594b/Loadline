import { redirect } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { computeScore } from "@/lib/score";
import { mailtoLink, managerMessage, skipCost, skipNudge, SKIP_WINDOW_DAYS } from "@/lib/nudges";
import { countSkips, recentCheckins, type Profile } from "@/lib/data";
import { addDays, formatDay, formatTime, localDay, weekStart, zonedTime } from "@/lib/time";
import { planNow, recordManagerMessage, saveCheckin, setBlockStatus } from "./actions";

const levelStyle = {
  ok: { label: "Sustainable", color: "text-ok", bar: "bg-ok" },
  watch: { label: "Getting heavy", color: "text-watch", bar: "bg-watch" },
  overloaded: { label: "Overloaded", color: "text-over", bar: "bg-over" },
} as const;

function Scale({ name, label, low, high, value }: { name: string; label: string; low: string; high: string; value?: number }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="mt-1 flex items-center gap-2 text-xs text-muted">
        <span className="w-16">{low}</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="flex cursor-pointer flex-col items-center">
            <input type="radio" name={name} value={n} defaultChecked={value === n} required className="peer sr-only" />
            <span className="grid h-8 w-8 place-items-center rounded-full border border-line text-sm text-ink peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white">
              {n}
            </span>
          </label>
        ))}
        <span className="w-16 text-right">{high}</span>
      </div>
    </fieldset>
  );
}

export default async function TodayPage() {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login?mode=signin");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  if (!profile) redirect("/login?mode=signin");
  const tz = profile.timezone;
  const now = new Date();
  const today = localDay(now, tz);
  const monday = weekStart(today);

  const [checkins, skips, todayCheckin, blocksRes, lastMsgRes, tokenRes] = await Promise.all([
    recentCheckins(supabase, user.id),
    countSkips(supabase, user.id),
    supabase.from("checkins").select("*").eq("user_id", user.id).eq("day", today).maybeSingle(),
    supabase
      .from("focus_blocks")
      .select("id, kind, starts_at, ends_at, status")
      .eq("user_id", user.id)
      .gte("starts_at", zonedTime(monday, "00:00", tz).toISOString())
      .lt("starts_at", zonedTime(addDays(today, 7), "00:00", tz).toISOString())
      .order("starts_at"),
    supabase.from("manager_messages").select("created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1),
    createAdminClient().from("google_tokens").select("user_id").eq("user_id", user.id).maybeSingle(),
  ]);

  const score = computeScore({ checkins, skipsLast14d: skips });
  const style = levelStyle[score.level];
  const nudge = skipNudge(skips);
  const blocks = blocksRes.data ?? [];
  const minutes = (b: { starts_at: string; ends_at: string }) => (Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60_000;

  const weekEnd = zonedTime(addDays(monday, 7), "00:00", tz).getTime();
  const thisWeekFocus = blocks.filter((b) => b.kind === "focus" && Date.parse(b.starts_at) < weekEnd);
  const plannedMin = thisWeekFocus.filter((b) => b.status !== "skipped").reduce((s, b) => s + minutes(b), 0);
  const keptMin = thisWeekFocus.filter((b) => b.status === "kept").reduce((s, b) => s + minutes(b), 0);
  const upcoming = blocks.filter((b) => b.status === "scheduled" && Date.parse(b.ends_at) > now.getTime());

  const lastMsg = lastMsgRes.data?.[0]?.created_at;
  const recentlyMessaged = lastMsg && now.getTime() - Date.parse(lastMsg) < SKIP_WINDOW_DAYS * 86_400_000;
  const msg = managerMessage(profile.display_name ?? "", skips);
  const c = todayCheckin.data;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Today</h1>

      {!tokenRes.data && (
        <div className="card border-watch text-sm">
          Loadline can&apos;t reach your Google Calendar yet. <Link className="text-brand underline" href="/login">Sign in with Google again</Link> to connect it.
        </div>
      )}

      {nudge.offerManagerMessage && !recentlyMessaged && (
        <div className="card space-y-3 border-over">
          <h2 className="font-medium">{nudge.title}</h2>
          <p className="text-sm text-muted">{nudge.message}</p>
          <pre className="whitespace-pre-wrap rounded-lg bg-paper p-3 text-sm">{msg.body}</pre>
          {profile.manager_email ? (
            <div className="flex flex-wrap gap-2">
              <a className="btn" href={mailtoLink(profile.manager_email, msg.subject, msg.body)}>Open in my email</a>
              <form action={recordManagerMessage}>
                <button className="btn-quiet">I sent it</button>
              </form>
            </div>
          ) : (
            <p className="text-sm">
              Add your manager&apos;s email in <Link href="/settings" className="text-brand underline">Settings</Link> to send this in one tap. Nothing is sent unless you send it.
            </p>
          )}
        </div>
      )}
      {nudge.level > 0 && nudge.level < 3 && (
        <div className="card text-sm">
          <strong>{nudge.title}.</strong> <span className="text-muted">{nudge.message}</span>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="text-sm font-medium text-muted">Load</h2>
          <div className="flex items-baseline gap-3">
            <span className={`text-5xl font-semibold ${style.color}`}>{score.value}</span>
            <span className={`font-medium ${style.color}`}>{style.label}</span>
          </div>
          <div className="h-2 rounded-full bg-paper">
            <div className={`h-2 rounded-full ${style.bar}`} style={{ width: `${score.value}%` }} />
          </div>
          <ul className="list-disc pl-5 text-sm text-muted">
            {score.reasons.map((r) => <li key={r}>{r}</li>)}
          </ul>
          <p className="text-sm text-muted">
            Focus this week: {(keptMin / 60).toFixed(1)}h kept of {(plannedMin / 60).toFixed(1)}h planned.
          </p>
        </section>

        <section className="card">
          <h2 className="mb-3 text-sm font-medium text-muted">{c ? "Today's check-in (you can update it)" : "Daily check-in"}</h2>
          <form action={saveCheckin} className="space-y-4">
            <input type="hidden" name="day" value={today} />
            <Scale name="mood" label="Mood" low="rough" high="great" value={c?.mood} />
            <Scale name="energy" label="Energy" low="drained" high="full" value={c?.energy} />
            <Scale name="workload" label="Workload" low="light" high="too much" value={c?.workload} />
            <label className="block">
              <span className="label">Sleep last night (hours)</span>
              <input name="sleep_hours" type="number" step="0.5" min="0" max="16" required defaultValue={c?.sleep_hours ?? 7} className="input w-28" />
            </label>
            <label className="block">
              <span className="label">Anything on your mind? (only you see this)</span>
              <input name="note" defaultValue={c?.note ?? ""} className="input" maxLength={500} />
            </label>
            <button className="btn">Save check-in</button>
          </form>
        </section>
      </div>

      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">Protected time</h2>
          <form action={planNow}>
            <button className="btn-quiet" disabled={!tokenRes.data}>Plan my week</button>
          </form>
        </div>
        {upcoming.length === 0 && <p className="text-sm text-muted">Nothing planned yet. Loadline plans every weekday morning, or press Plan my week.</p>}
        <ul className="divide-y divide-line">
          {upcoming.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="w-28 font-medium">{formatDay(b.starts_at, tz)}</span>
              <span className="w-36">{formatTime(b.starts_at, tz)} to {formatTime(b.ends_at, tz)}</span>
              <span className="text-muted">{b.kind === "focus" ? "Focus" : "Break"}</span>
              {b.kind === "focus" && (
                <form action={setBlockStatus} className="ml-auto flex items-center gap-2">
                  <input type="hidden" name="id" value={b.id} />
                  <span className="hidden max-w-xs text-xs text-muted lg:inline">{skipCost(minutes(b), keptMin, plannedMin)}</span>
                  <button name="status" value="skipped" className="btn-quiet" title={skipCost(minutes(b), keptMin, plannedMin)}>Skip</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
