import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createBlockEvent, getAccessToken, readCalendar } from "@/lib/google";
import { planDay, type Interval } from "@/lib/planner";
import { addDays, localDay, weekday, zonedTime } from "@/lib/time";
import { refreshScore, type Profile } from "@/lib/data";

export type PlanResult = { created: number; markedSkipped: number; markedKept: number; level: string };

const hoursIn = (list: Interval[], from: Date, to: Date) =>
  list.reduce((sum, i) => {
    const s = Math.max(i.start.getTime(), from.getTime());
    const e = Math.min(i.end.getTime(), to.getTime());
    return sum + Math.max(0, e - s) / 3_600_000;
  }, 0);

/**
 * Syncs past blocks with the calendar, then fills the next `days` working days
 * with focus blocks (and breaks when overloaded). Safe to run repeatedly.
 */
export async function planForUser(userId: string, days = 5, now = new Date()): Promise<PlanResult> {
  const db = createAdminClient();
  const { data: profile } = await db.from("profiles").select("*").eq("id", userId).single<Profile>();
  const { data: token } = await db.from("google_tokens").select("refresh_token").eq("user_id", userId).single();
  if (!profile || !token) throw new Error("Connect Google Calendar first.");

  const tz = profile.timezone;
  const today = localDay(now, tz);
  const rangeStart = zonedTime(addDays(today, -7), "00:00", tz);
  const rangeEnd = zonedTime(addDays(today, days + 3), "00:00", tz);

  const accessToken = await getAccessToken(token.refresh_token);
  const cal = await readCalendar(accessToken, rangeStart, rangeEnd);

  // 1. Sync: blocks the user deleted in Google count as skipped; finished ones count as kept.
  const { data: existing } = await db
    .from("focus_blocks")
    .select("id, kind, starts_at, ends_at, google_event_id, status")
    .eq("user_id", userId)
    .gte("starts_at", rangeStart.toISOString());
  let markedSkipped = 0;
  let markedKept = 0;
  for (const b of existing ?? []) {
    if (b.status !== "scheduled" || !b.google_event_id) continue;
    if (!cal.loadlineEventIds.has(b.google_event_id)) {
      await db.from("focus_blocks").update({ status: "skipped", skipped_at: now.toISOString() }).eq("id", b.id);
      b.status = "skipped";
      markedSkipped++;
    } else if (new Date(b.ends_at) <= now) {
      await db.from("focus_blocks").update({ status: "kept" }).eq("id", b.id);
      markedKept++;
    }
  }

  // 2. Score, using today's meeting load.
  const todayStart = zonedTime(today, profile.work_start.slice(0, 5), tz);
  const todayEnd = zonedTime(today, profile.work_end.slice(0, 5), tz);
  const { score } = await refreshScore(db, userId, hoursIn(cal.meetings, todayStart, todayEnd));
  const overloaded = score.level === "overloaded";
  const perDay = Math.min(4, profile.focus_blocks_per_day + (score.level === "ok" ? 0 : 1));

  // 3. Plan each upcoming working day.
  let created = 0;
  for (let i = 0; i < days; i++) {
    const day = addDays(today, i);
    const wd = weekday(day);
    if (wd === 0 || wd === 6) continue;
    const workStart = zonedTime(day, profile.work_start.slice(0, 5), tz);
    const workEnd = zonedTime(day, profile.work_end.slice(0, 5), tz);

    const alreadyFocus = (existing ?? []).filter(
      (b) => b.kind === "focus" && b.status !== "skipped" && localDay(new Date(b.starts_at), tz) === day,
    ).length;
    const alreadyBreaks = (existing ?? []).some((b) => b.kind === "break" && localDay(new Date(b.starts_at), tz) === day);

    const blocks = planDay({
      busy: cal.busy,
      workStart,
      workEnd,
      now,
      focusMinutes: profile.focus_block_minutes,
      focusBlocks: Math.max(0, perDay - alreadyFocus),
      addBreaks: overloaded && !alreadyBreaks,
    });

    for (const block of blocks) {
      const eventId = await createBlockEvent(accessToken, block, tz);
      await db.from("focus_blocks").insert({
        user_id: userId,
        kind: block.kind,
        starts_at: block.start.toISOString(),
        ends_at: block.end.toISOString(),
        google_event_id: eventId,
      });
      cal.busy.push(block);
      created++;
    }
  }

  return { created, markedSkipped, markedKept, level: score.level };
}
