"use client";

import { useEffect, useState } from "react";

/** Offers the browser's time zone when the profile still has the default. */
export function TimezoneDefault({ current }: { current: string }) {
  const [tz, setTz] = useState<string | null>(null);
  useEffect(() => setTz(Intl.DateTimeFormat().resolvedOptions().timeZone), []);
  if (!tz || tz === current) return null;
  return (
    <button
      type="button"
      className="mt-1 text-xs text-brand underline"
      onClick={() => {
        const input = document.getElementById("timezone") as HTMLInputElement | null;
        if (input) input.value = tz;
      }}
    >
      Use {tz}
    </button>
  );
}
