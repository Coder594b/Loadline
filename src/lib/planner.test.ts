import { describe, expect, it } from "vitest";
import { freeGaps, planDay } from "./planner";

const t = (hhmm: string) => new Date(`2026-11-30T${hhmm}:00Z`);

describe("planner", () => {
  it("finds gaps between meetings", () => {
    const gaps = freeGaps([{ start: t("10:00"), end: t("11:00") }, { start: t("10:30"), end: t("12:00") }], { start: t("09:00"), end: t("17:00") });
    expect(gaps.map((g) => [g.start.toISOString().slice(11, 16), g.end.toISOString().slice(11, 16)])).toEqual([
      ["09:00", "10:00"],
      ["12:00", "17:00"],
    ]);
  });

  it("places focus blocks in free time and never over meetings", () => {
    const busy = [{ start: t("09:30"), end: t("12:00") }];
    const plan = planDay({ busy, workStart: t("09:00"), workEnd: t("17:00"), now: t("07:00"), focusMinutes: 90, focusBlocks: 2, addBreaks: false });
    expect(plan.map((p) => p.start.toISOString().slice(11, 16))).toEqual(["12:00", "13:45"]);
    expect(plan.every((p) => p.kind === "focus")).toBe(true);
  });

  it("adds a break after a long run of meetings when asked", () => {
    const busy = [{ start: t("09:00"), end: t("12:00") }];
    const plan = planDay({ busy, workStart: t("09:00"), workEnd: t("17:00"), now: t("07:00"), focusMinutes: 90, focusBlocks: 1, addBreaks: true });
    expect(plan[0]).toMatchObject({ kind: "break" });
    expect(plan[0].start.toISOString().slice(11, 16)).toBe("12:00");
    expect(plan[1].start.toISOString().slice(11, 16)).toBe("12:15");
  });

  it("does not plan in the past", () => {
    const plan = planDay({ busy: [], workStart: t("09:00"), workEnd: t("17:00"), now: t("16:10"), focusMinutes: 90, focusBlocks: 1, addBreaks: false });
    expect(plan).toEqual([]);
  });
});
