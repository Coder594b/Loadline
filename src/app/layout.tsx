import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Loadline: see overload coming and protect your focus time",
  description:
    "A 20-second daily check-in spots when your workload is getting too heavy. Loadline then books focus time and breaks on your Google Calendar.",
  openGraph: {
    title: "Loadline",
    description: "See overload coming. Protect your focus time on Google Calendar.",
    type: "website",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let signedIn = false;
  try {
    const supabase = await createClient();
    signedIn = !!(await supabase.auth.getUser()).data.user;
  } catch {
    // Env not configured yet; render the public pages anyway.
  }

  return (
    <html lang="en" className="scroll-smooth">
      <body className="min-h-screen antialiased">
        <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center gap-5 px-4 py-3 text-sm">
            <Link href="/" className="flex items-center gap-2 text-base font-semibold">
              <span aria-hidden className="grid h-6 w-6 place-items-center rounded-md bg-brand text-xs font-bold text-white">L</span>
              Loadline
            </Link>
            {signedIn ? (
              <>
                <Link href="/today" className="text-muted hover:text-ink">Today</Link>
                <Link href="/team" className="text-muted hover:text-ink">Team</Link>
                <Link href="/settings" className="text-muted hover:text-ink">Settings</Link>
              </>
            ) : (
              <div className="hidden gap-5 sm:flex">
                <Link href="/#how" className="text-muted hover:text-ink">How it works</Link>
                <Link href="/#teams" className="text-muted hover:text-ink">For teams</Link>
                <Link href="/#pricing" className="text-muted hover:text-ink">Pricing</Link>
              </div>
            )}
            <div className="ml-auto">
              {signedIn ? (
                <form action="/auth/signout" method="post">
                  <button className="text-muted hover:text-ink">Sign out</button>
                </form>
              ) : (
                <div className="flex items-center gap-4">
                  <Link href="/login?mode=signin" className="text-muted hover:text-ink">Sign in</Link>
                  <Link href="/login" className="btn">Start free</Link>
                </div>
              )}
            </div>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
