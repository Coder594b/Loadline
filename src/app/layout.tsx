import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Loadline",
  description: "Spot overload early and protect your focus time on Google Calendar.",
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
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="border-b border-line bg-white">
          <nav className="mx-auto flex max-w-4xl items-center gap-5 px-4 py-3 text-sm">
            <Link href="/" className="text-base font-semibold">
              Loadline
            </Link>
            {signedIn && (
              <>
                <Link href="/today" className="text-muted hover:text-ink">Today</Link>
                <Link href="/team" className="text-muted hover:text-ink">Team</Link>
                <Link href="/settings" className="text-muted hover:text-ink">Settings</Link>
              </>
            )}
            <div className="ml-auto">
              {signedIn ? (
                <form action="/auth/signout" method="post">
                  <button className="text-muted hover:text-ink">Sign out</button>
                </form>
              ) : (
                <Link href="/login" className="btn">Sign in</Link>
              )}
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
