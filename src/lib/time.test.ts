import { describe, expect, it } from "vitest";
import { localDay, weekStart, zonedTime } from "./time";

describe("time", () => {
  it("converts New York wall time to UTC in winter and summer", () => {
    expect(zonedTime("2026-11-30", "09:00", "America/New_York").toISOString()).toBe("2026-11-30T14:00:00.000Z");
    expect(zonedTime("2026-07-01", "09:00", "America/New_York").toISOString()).toBe("2026-07-01T13:00:00.000Z");
  });
  it("finds the local day and week start", () => {
    expect(localDay(new Date("2026-11-28T03:00:00Z"), "America/New_York")).toBe("2026-11-27");
    expect(weekStart("2026-11-27")).toBe("2026-11-23");
  });
});
