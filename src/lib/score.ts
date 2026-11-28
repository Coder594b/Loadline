// Overload score: 0 (fine) to 100 (overloaded).
// Check-ins are the sensor. Skipped focus blocks and heavy meeting days add to it.

export type CheckIn = {
  day: string; // YYYY-MM-DD
  mood: number; // 1-5, 5 = great
  energy: number; // 1-5, 5 = full
  sleep_hours: number;
  workload: number; // 1-5, 5 = way too much
};

export type ScoreInput = {
  checkins: CheckIn[]; // any order, any length; the last 7 by day are used
  skipsLast14d: number;
  meetingHoursToday?: number;
};

export type Level = "ok" | "watch" | "overloaded";

export type Score = { value: number; level: Level; reasons: string[] };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function dayStrain(c: CheckIn): number {
  const mood = (5 - c.mood) / 4;
  const energy = (5 - c.energy) / 4;
  const sleep = clamp01((7.5 - c.sleep_hours) / 3); // 4.5h or less = full strain
  const workload = (c.workload - 1) / 4;
  return (mood + energy + sleep + workload) / 4;
}

export function levelFor(value: number): Level {
  if (value >= 65) return "overloaded";
  if (value >= 40) return "watch";
  return "ok";
}

export function computeScore({ checkins, skipsLast14d, meetingHoursToday = 0 }: ScoreInput): Score {
  const recent = [...checkins].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 7);
  const reasons: string[] = [];

  // Recent days count more: weights 7, 6, 5 ... for newest to oldest.
  let strain = 0;
  if (recent.length) {
    let total = 0;
    recent.forEach((c, i) => {
      const w = 7 - i;
      strain += dayStrain(c) * w;
      total += w;
    });
    strain /= total;
  }

  const skipFactor = clamp01(skipsLast14d / 6);
  const meetingFactor = clamp01((meetingHoursToday - 4) / 4);
  const value = Math.round(100 * clamp01(0.75 * strain + 0.15 * skipFactor + 0.1 * meetingFactor));

  if (recent.length) {
    const avg = (k: keyof CheckIn) => recent.reduce((s, c) => s + Number(c[k]), 0) / recent.length;
    if (avg("sleep_hours") < 6.5) reasons.push(`You've averaged ${avg("sleep_hours").toFixed(1)}h of sleep`);
    if (avg("workload") >= 4) reasons.push("Your workload has felt heavy most days");
    if (avg("energy") <= 2.5) reasons.push("Your energy has been low");
    if (avg("mood") <= 2.5) reasons.push("Your mood has been low");
  } else {
    reasons.push("No check-ins yet, so this is a rough guess");
  }
  if (skipsLast14d >= 3) reasons.push(`You've skipped ${skipsLast14d} focus blocks in two weeks`);
  if (meetingHoursToday > 5) reasons.push(`${meetingHoursToday.toFixed(1)}h of meetings today`);

  return { value, level: levelFor(value), reasons };
}
