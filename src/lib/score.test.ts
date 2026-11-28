import { describe, expect, it } from "vitest";
import { computeScore, dayStrain } from "./score";

const day = (d: string, mood: number, energy: number, sleep: number, workload: number) => ({ day: d, mood, energy, sleep_hours: sleep, workload });

describe("score", () => {
  it("is zero strain on a great day", () => {
    expect(dayStrain(day("2026-11-27", 5, 5, 8, 1))).toBe(0);
  });
  it("is full strain on a terrible day", () => {
    expect(dayStrain(day("2026-11-27", 1, 1, 4, 5))).toBe(1);
  });
  it("rates a good week as ok", () => {
    const s = computeScore({ checkins: [day("2026-11-26", 4, 4, 7.5, 2), day("2026-11-27", 4, 4, 8, 2)], skipsLast14d: 0 });
    expect(s.level).toBe("ok");
  });
  it("rates a rough week with skips as overloaded", () => {
    const week = ["21", "22", "23", "24", "25", "26", "27"].map((d) => day(`2026-11-${d}`, 2, 1, 5, 5));
    const s = computeScore({ checkins: week, skipsLast14d: 6, meetingHoursToday: 7 });
    expect(s.level).toBe("overloaded");
    expect(s.reasons.join(" ")).toMatch(/skipped 6/);
  });
  it("weights recent days more", () => {
    const badRecent = computeScore({ checkins: [day("2026-11-20", 5, 5, 8, 1), day("2026-11-27", 1, 1, 4, 5)], skipsLast14d: 0 });
    const badOld = computeScore({ checkins: [day("2026-11-20", 1, 1, 4, 5), day("2026-11-27", 5, 5, 8, 1)], skipsLast14d: 0 });
    expect(badRecent.value).toBeGreaterThan(badOld.value);
  });
});
