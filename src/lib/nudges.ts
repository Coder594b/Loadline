// "Nudge, don't block": skipping is always allowed, but the app shows the cost
// and the tone escalates gently. After repeated skips the worker is offered a
// message to their manager that they choose to send. Nothing goes to the manager automatically.

export const SKIP_WINDOW_DAYS = 14;
export const MANAGER_OFFER_THRESHOLD = 5;

export type Nudge = {
  level: 0 | 1 | 2 | 3;
  title: string;
  message: string;
  offerManagerMessage: boolean;
};

export function skipNudge(skipsInWindow: number): Nudge {
  if (skipsInWindow >= MANAGER_OFFER_THRESHOLD) {
    return {
      level: 3,
      title: "Your focus time keeps getting squeezed out",
      message: `You've skipped ${skipsInWindow} focus blocks in two weeks. That usually means the workload, not you, is the problem. Want to flag it to your manager? You decide, and you see the message first.`,
      offerManagerMessage: true,
    };
  }
  if (skipsInWindow >= 3) {
    return {
      level: 2,
      title: "Skips are adding up",
      message: `${skipsInWindow} skipped blocks in two weeks. Try protecting just one block tomorrow, even a short one.`,
      offerManagerMessage: false,
    };
  }
  if (skipsInWindow >= 1) {
    return {
      level: 1,
      title: "One skip is fine",
      message: "Things come up. Your next block is still on the calendar.",
      offerManagerMessage: false,
    };
  }
  return { level: 0, title: "", message: "", offerManagerMessage: false };
}

/** Shown next to the Skip button so the trade-off is visible before the click. */
export function skipCost(blockMinutes: number, keptMinutesThisWeek: number, targetMinutesThisWeek: number): string {
  const after = Math.max(0, targetMinutesThisWeek - blockMinutes);
  const hours = (m: number) => (m / 60).toFixed(m % 60 ? 1 : 0);
  return `Skipping drops this week's planned focus from ${hours(targetMinutesThisWeek)}h to ${hours(after)}h (${hours(keptMinutesThisWeek)}h kept so far).`;
}

export function managerMessage(name: string, skipsInWindow: number): { subject: string; body: string } {
  return {
    subject: "Quick flag on my workload",
    body: [
      "Hi,",
      "",
      `Over the last two weeks I've had to give up ${skipsInWindow} of my planned focus blocks to keep up with incoming work. I'd like to keep doing my best work, so could we find 15 minutes to look at priorities or what can move?`,
      "",
      "Thanks,",
      name,
    ].join("\n"),
  };
}

export function mailtoLink(to: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
