import { describe, expect, it } from "vitest";
import { managerMessage, skipCost, skipNudge } from "./nudges";

describe("nudges", () => {
  it("escalates gently and only offers the manager message after 5 skips", () => {
    expect(skipNudge(0).level).toBe(0);
    expect(skipNudge(1).level).toBe(1);
    expect(skipNudge(3).level).toBe(2);
    expect(skipNudge(4).offerManagerMessage).toBe(false);
    expect(skipNudge(5).offerManagerMessage).toBe(true);
  });
  it("explains the cost of a skip", () => {
    expect(skipCost(90, 60, 450)).toBe("Skipping drops this week's planned focus from 7.5h to 6h (1h kept so far).");
  });
  it("writes a message in the worker's name", () => {
    expect(managerMessage("Sam", 5).body).toContain("5 of my planned focus blocks");
  });
});
