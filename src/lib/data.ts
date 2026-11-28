import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeScore, type CheckIn } from "@/lib/score";
import { SKIP_WINDOW_DAYS } from "@/lib/nudges";

export type Profile = {
  id: string;
  display_name: string | null;
  timezone: string;
  work_start: string;
  work_end: string;
  focus_block_minutes: number;
  focus_blocks_per_day: number;
  manager_email: string | null;
  share_alerts_with_manager: boolean;
  overload_score: number | null;
  overload_level: "ok" | "watch" | "overloaded" | null;
};

export async function countSkips(db: SupabaseClient, userId: string, now = new Date()): Promise<number> {
  const since = new Date(now.getTime() - SKIP_WINDOW_DAYS * 86_400_000).toISOString();
  const { count } = await db
    .from("focus_blocks")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("kind", "focus")
    .eq("status", "skipped")
    .gte("skipped_at", since);
  return count ?? 0;
}

export async function recentCheckins(db: SupabaseClient, userId: string): Promise<CheckIn[]> {
  const { data } = await db
    .from("checkins")
    .select("day, mood, energy, sleep_hours, workload")
    .eq("user_id", userId)
    .order("day", { ascending: false })
    .limit(7);
  return (data ?? []).map((c) => ({ ...c, sleep_hours: Number(c.sleep_hours) }));
}

/** Recomputes the score and stores it on the profile (used for the opt-in manager view). */
export async function refreshScore(db: SupabaseClient, userId: string, meetingHoursToday?: number) {
  const [checkins, skips] = await Promise.all([recentCheckins(db, userId), countSkips(db, userId)]);
  const score = computeScore({ checkins, skipsLast14d: skips, meetingHoursToday });
  await db.from("profiles").update({ overload_score: score.value, overload_level: score.level }).eq("id", userId);
  return { score, skips, checkins };
}
