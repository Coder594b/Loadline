import type { Metadata } from "next";
import Link from "next/link";
import { GoogleButton } from "./google-button";

export const metadata: Metadata = { title: "Sign up or sign in · Loadline" };

const PLANS: Record<string, string> = { free: "Free", pro: "Pro", team: "Team" };

const access = [
  "See when you're busy, so it can find open time",
  "Add and remove its own focus and break events",
  "Never read your other events' details or attendees",
];

function Tick() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-ok" fill="currentColor">
      <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
    </svg>
  );
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; mode?: string; plan?: string }>;
}) {
  const { error, mode, plan } = await searchParams;
  const signup = mode !== "signin";
  const planName = plan ? PLANS[plan] : undefined;

  return (
    <div className="grid min-h-[calc(100vh-57px)] lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-ink px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-brand/30 blur-3xl" />
        <div className="relative">
          <p className="text-sm font-medium text-slate-300">Loadline</p>
          <h2 className="mt-6 max-w-md text-3xl leading-tight font-semibold">
            Spot overload days before it hits, and get your focus time back.
          </h2>
          <ul className="mt-8 space-y-4 text-slate-300">
            <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />A 20-second check-in each morning</li>
            <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />Focus blocks booked around your meetings</li>
            <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />Your answers stay private, even from your manager</li>
          </ul>
        </div>
        <div className="relative max-w-sm rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>This week</span>
            <span>Load score</span>
          </div>
          <div className="mt-3 flex items-end gap-2" aria-hidden>
            {[38, 44, 57, 63, 52].map((v, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div className={`w-full rounded-md ${v >= 55 ? "bg-watch" : "bg-ok"}`} style={{ height: `${v}px` }} />
                <span className="text-[10px] text-slate-400">{"MTWTF"[i]}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-slate-300">Thursday got heavy, so Loadline added a focus block and a break.</p>
        </div>
      </aside>

      {/* Form */}
      <section className="flex items-center justify-center bg-paper px-4 py-12 sm:px-8">
        <div className="w-full max-w-[400px]">
          <div className="rounded-2xl border border-line bg-white p-8 shadow-sm">
            <span aria-hidden className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-base font-bold text-white">L</span>
            <h1 className="mt-6 text-2xl font-semibold tracking-tight">
              {signup ? "Create your Loadline account" : "Welcome back"}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {signup
                ? "Connect Google Calendar and do your first check-in in under a minute."
                : "Sign in with the Google account you used before."}
            </p>

            {planName && signup && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand-dark">
                {planName} plan{plan !== "free" && " · starts on Free, upgrade anytime"}
              </p>
            )}

            {error && (
              <p role="alert" className="mt-4 rounded-lg bg-over/10 px-3 py-2 text-sm text-over">
                Sign-in didn&apos;t finish: {error}. Please try again.
              </p>
            )}

            <div className="mt-6">
              <GoogleButton label={signup ? "Sign up with Google" : "Sign in with Google"} />
            </div>

            <div className="mt-6 rounded-xl bg-paper p-4">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">What Loadline can do with your calendar</p>
              <ul className="mt-3 space-y-2 text-sm">
                {access.map((a) => (
                  <li key={a} className="flex gap-2"><Tick />{a}</li>
                ))}
              </ul>
            </div>

            <p className="mt-6 text-center text-sm text-muted">
              {signup ? "Already have an account? " : "New to Loadline? "}
              <Link
                href={signup ? "/login?mode=signin" : "/login"}
                className="font-medium text-brand hover:text-brand-dark"
              >
                {signup ? "Sign in" : "Create an account"}
              </Link>
            </p>
          </div>
          <p className="mt-6 text-center text-xs leading-relaxed text-muted">
            Free plan, no card needed. You can disconnect your calendar anytime from your Google account.
          </p>
        </div>
      </section>
    </div>
  );
}
