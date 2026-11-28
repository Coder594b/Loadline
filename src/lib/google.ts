import "server-only";
import { env } from "@/lib/env";
import type { Interval } from "@/lib/planner";

export const GOOGLE_SCOPES = "https://www.googleapis.com/auth/calendar.events";
const API = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

export class GoogleAuthError extends Error {}

export async function getAccessToken(refreshToken: string): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.googleClientId(),
      client_secret: env.googleClientSecret(),
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new GoogleAuthError(json.error_description ?? json.error ?? "Google token refresh failed");
  return json.access_token as string;
}

type GoogleEvent = {
  id: string;
  status?: string;
  transparency?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  attendees?: { self?: boolean; responseStatus?: string }[];
  extendedProperties?: { private?: Record<string, string> };
};

export type CalendarSnapshot = {
  busy: Interval[]; // everything that occupies time, including our own blocks
  meetings: Interval[]; // busy time that is not a Loadline block
  loadlineEventIds: Set<string>;
};

export async function readCalendar(accessToken: string, timeMin: Date, timeMax: Date): Promise<CalendarSnapshot> {
  const snapshot: CalendarSnapshot = { busy: [], meetings: [], loadlineEventIds: new Set() };
  let pageToken: string | undefined;
  do {
    const params = new URLSearchParams({
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "250",
    });
    if (pageToken) params.set("pageToken", pageToken);
    const res = await fetch(`${API}?${params}`, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!res.ok) throw new Error(`Google Calendar list failed: ${res.status} ${await res.text()}`);
    const json = (await res.json()) as { items: GoogleEvent[]; nextPageToken?: string };

    for (const e of json.items ?? []) {
      if (e.status === "cancelled" || !e.start?.dateTime || !e.end?.dateTime) continue; // skip all-day
      const ours = e.extendedProperties?.private?.loadline;
      if (ours) snapshot.loadlineEventIds.add(e.id);
      if (e.transparency === "transparent") continue;
      if (e.attendees?.some((a) => a.self && a.responseStatus === "declined")) continue;
      const interval = { start: new Date(e.start.dateTime), end: new Date(e.end.dateTime) };
      snapshot.busy.push(interval);
      if (!ours) snapshot.meetings.push(interval);
    }
    pageToken = json.nextPageToken;
  } while (pageToken);
  return snapshot;
}

export async function createBlockEvent(
  accessToken: string,
  block: Interval & { kind: "focus" | "break" },
  timeZone: string,
): Promise<string> {
  const isFocus = block.kind === "focus";
  const res = await fetch(API, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      summary: isFocus ? "Focus time (Loadline)" : "Break (Loadline)",
      description: isFocus
        ? "Protected by Loadline. You can still move or skip it; Loadline will show you what it costs."
        : "A short break after a long run of meetings.",
      start: { dateTime: block.start.toISOString(), timeZone },
      end: { dateTime: block.end.toISOString(), timeZone },
      colorId: isFocus ? "9" : "2",
      transparency: "opaque",
      reminders: { useDefault: false },
      extendedProperties: { private: { loadline: block.kind } },
    }),
  });
  if (!res.ok) throw new Error(`Google Calendar insert failed: ${res.status} ${await res.text()}`);
  return ((await res.json()) as { id: string }).id;
}

export async function deleteEvent(accessToken: string, eventId: string): Promise<void> {
  const res = await fetch(`${API}/${encodeURIComponent(eventId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok && res.status !== 404 && res.status !== 410) {
    throw new Error(`Google Calendar delete failed: ${res.status}`);
  }
}
