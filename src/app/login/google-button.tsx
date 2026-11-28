"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const SCOPES = "https://www.googleapis.com/auth/calendar.events";

export function GoogleButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn w-full"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await createClient().auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
            scopes: SCOPES,
            // offline + consent makes Google return a refresh token every time.
            queryParams: { access_type: "offline", prompt: "consent" },
          },
        });
      }}
    >
      {busy ? "Opening Google…" : "Continue with Google"}
    </button>
  );
}
