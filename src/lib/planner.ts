// Finds open slots for focus blocks and breaks inside working hours.
// Pure functions so they are easy to test; Google calls live in google.ts.

export type Interval = { start: Date; end: Date };

const MIN = 60_000;

export function mergeIntervals(list: Interval[]): Interval[] {
  const sorted = [...list].sort((a, b) => a.start.getTime() - b.start.getTime());
  const out: Interval[] = [];
  for (const i of sorted) {
    const last = out[out.length - 1];
    if (last && i.start.getTime() <= last.end.getTime()) {
      if (i.end > last.end) last.end = new Date(i.end);
    } else {
      out.push({ start: new Date(i.start), end: new Date(i.end) });
    }
  }
  return out;
}

export function freeGaps(busy: Interval[], window: Interval): Interval[] {
  const gaps: Interval[] = [];
  let cursor = window.start;
  for (const b of mergeIntervals(busy)) {
    if (b.end <= window.start || b.start >= window.end) continue;
    if (b.start > cursor) gaps.push({ start: cursor, end: b.start });
    if (b.end > cursor) cursor = b.end;
  }
  if (cursor < window.end) gaps.push({ start: cursor, end: window.end });
  return gaps;
}

/** Rounds up to the next quarter hour so blocks start at tidy times. */
export function roundUpQuarter(d: Date): Date {
  const q = 15 * MIN;
  return new Date(Math.ceil(d.getTime() / q) * q);
}

export type PlanDayInput = {
  busy: Interval[];
  workStart: Date;
  workEnd: Date;
  now: Date;
  focusMinutes: number;
  focusBlocks: number; // how many focus blocks to add
  addBreaks: boolean; // add a 15 min break after long runs of meetings
};

export type PlannedBlock = Interval & { kind: "focus" | "break" };

export function planDay(input: PlanDayInput): PlannedBlock[] {
  const start = roundUpQuarter(input.now > input.workStart ? input.now : input.workStart);
  const window = { start, end: input.workEnd };
  if (window.end <= window.start) return [];

  const busy = mergeIntervals(input.busy);
  const planned: PlannedBlock[] = [];

  if (input.addBreaks) {
    for (const run of busy) {
      if (run.end.getTime() - run.start.getTime() < 120 * MIN) continue;
      const b = { start: run.end, end: new Date(run.end.getTime() + 15 * MIN) };
      if (b.start < window.start || b.end > window.end) continue;
      const clear = freeGaps(busy, window).some((g) => g.start <= b.start && g.end >= b.end);
      if (clear) planned.push({ ...b, kind: "break" });
    }
  }

  const blocked = [...busy, ...planned];
  let remaining = input.focusBlocks;
  for (const gap of freeGaps(blocked, window)) {
    let s = roundUpQuarter(gap.start);
    while (remaining > 0 && s.getTime() + input.focusMinutes * MIN <= gap.end.getTime()) {
      const e = new Date(s.getTime() + input.focusMinutes * MIN);
      planned.push({ start: s, end: e, kind: "focus" });
      remaining--;
      s = new Date(e.getTime() + 15 * MIN); // leave a breather between back-to-back blocks
    }
    if (remaining === 0) break;
  }

  return planned.sort((a, b) => a.start.getTime() - b.start.getTime());
}
