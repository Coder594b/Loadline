import Link from "next/link";
import { CalendarPreview } from "@/components/landing/calendar-preview";

const steps = [
  {
    n: "1",
    title: "Check in in 20 seconds",
    body: "Each morning, rate your mood, energy and workload, and log your sleep. That's all Loadline asks of you.",
  },
  {
    n: "2",
    title: "See overload before it hits",
    body: "Your load score combines your check-ins, your meeting hours and the focus time you've had to give up. It rises days before a bad week.",
  },
  {
    n: "3",
    title: "Your calendar adjusts",
    body: "Loadline books focus blocks in the gaps between meetings, adds one more when your load climbs, and slots in short breaks after long meeting runs.",
  },
];

const plans = [
  {
    name: "Free",
    price: "$0",
    per: "",
    pitch: "For trying it on your own calendar.",
    features: ["Daily check-in and load score", "1 focus block a day", "2 weeks of history"],
    cta: "Start free",
    href: "/login?plan=free",
  },
  {
    name: "Pro",
    price: "$6",
    per: "per month",
    pitch: "For people who want their focus time protected every day.",
    features: ["Up to 4 focus blocks a day", "Breaks after long meeting runs", "Skip nudges and the manager note", "Full history"],
    cta: "Start free, upgrade later",
    href: "/login?plan=pro",
    highlight: true,
  },
  {
    name: "Team",
    price: "$5",
    per: "per person a month",
    pitch: "For managers who want to spot overload across the team.",
    features: ["Everything in Pro for each person", "Anonymous weekly team trends", "Minimum group size, so nobody is singled out", "Opt-in alert sharing"],
    cta: "Start a team",
    href: "/login?plan=team",
  },
];

const faqs = [
  {
    q: "Is this a wellness app?",
    a: "No. Loadline is a workload tool. The check-in is the sensor, and the product is a calendar that protects time for real work before you run out of steam.",
  },
  {
    q: "Can I skip a focus block when something urgent comes up?",
    a: "Always. Loadline never blocks you. It shows what a skip costs you this week, and if skips keep piling up it treats that as a sign the workload is too high.",
  },
  {
    q: "Will my manager see my answers?",
    a: "Never. Your check-ins and notes are visible only to you. Managers on a Team plan see anonymous weekly averages, and only for weeks where at least five people checked in. You can choose to share your load level, and it's off unless you turn it on.",
  },
  {
    q: "What does Loadline do with my calendar?",
    a: "It reads when you're busy so it can find gaps, and it adds and removes its own focus and break events. It doesn't touch your other events.",
  },
  {
    q: "Which calendars work?",
    a: "Google Calendar today. Outlook is on the list.",
  },
];

function Check() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-brand" fill="currentColor">
      <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
    </svg>
  );
}

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-14 pb-20 md:grid-cols-[1.1fr_1fr] md:pt-20">
          <div>
            <p className="mb-4 inline-block rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand-dark">
              For Google Calendar users and small teams
            </p>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              See overload coming. Protect your focus time.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Loadline turns a 20-second daily check-in into a load score, then books focus time and breaks around your
              meetings on Google Calendar, before a heavy week turns into a bad one.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/login" className="btn px-5 py-3 text-base">Start free with Google</Link>
              <Link href="#how" className="btn-quiet px-5 py-3 text-base">See how it works</Link>
            </div>
            <p className="mt-4 text-sm text-muted">Free plan, no card needed. Your check-ins stay private.</p>
          </div>
          <CalendarPreview />
        </div>
      </section>

      {/* Problem */}
      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-2xl font-semibold sm:text-3xl">Meetings fill the gaps. Real work moves to the evening.</h2>
        <p className="mt-4 text-muted">
          Calendar tools can find you an open slot, but they can&apos;t tell when you&apos;re running on fumes. Loadline
          watches how you&apos;re actually doing and changes your week to match.
        </p>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-semibold sm:text-3xl">How it works</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="card">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-sm font-semibold text-white">{s.n}</span>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Nudge, don't block */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold sm:text-3xl">Nudges, not rules</h2>
          <p className="mt-4 text-muted">
            Urgent work happens, so you can always skip a focus block. Before you do, Loadline shows what it costs you
            this week. Skips count toward your load score, and the nudges get firmer as they add up.
          </p>
          <p className="mt-4 text-muted">
            After five skips in two weeks, Loadline drafts a short note to your manager asking to look at priorities.
            You read it first, and nothing is sent unless you send it.
          </p>
        </div>
        <div className="card space-y-3">
          <div className="flex flex-wrap items-center gap-3 border-b border-line pb-3 text-sm">
            <span className="font-medium">2:00 to 3:30 PM</span>
            <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand-dark">Focus</span>
            <span className="ml-auto rounded-lg border border-line px-3 py-1 text-sm">Skip</span>
          </div>
          <p className="text-sm text-muted">Skipping drops this week&apos;s focus time from 7.5h to 6h.</p>
          <div className="rounded-xl border border-over/30 bg-over/5 p-4 text-sm">
            <p className="font-medium">Your focus time keeps getting squeezed out</p>
            <p className="mt-1 text-muted">5 skipped blocks in two weeks. Want to flag the workload to your manager? You decide.</p>
          </div>
        </div>
      </section>

      {/* Teams and privacy */}
      <section id="teams" className="scroll-mt-20 bg-ink py-16 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-2xl font-semibold sm:text-3xl">Built for teams, private to each person</h2>
          <p className="mt-4 max-w-2xl text-slate-300">
            Managers get an early warning when the whole team is stretched, without anyone feeling watched.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              ["Anonymous trends only", "Managers see weekly team averages for mood, energy, workload, sleep and focus time kept. Never one person's answers."],
              ["Nobody can be singled out", "A week only shows up once at least five people have checked in. Smaller groups see nothing."],
              ["Sharing is your choice", "You can share your load level with your manager. It's off by default, and your answers and notes are never shared."],
            ].map(([t, b]) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <h3 className="font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-slate-300">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
        <h2 className="text-center text-2xl font-semibold sm:text-3xl">Simple pricing</h2>
        <p className="mt-3 text-center text-muted">Start free. Upgrade when Loadline has earned it.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {plans.map((p) => (
            <div key={p.name} className={`card flex flex-col ${p.highlight ? "border-brand ring-1 ring-brand" : ""}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{p.name}</h3>
                {p.highlight && <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand-dark">Most popular</span>}
              </div>
              <p className="mt-3">
                <span className="text-4xl font-semibold">{p.price}</span>
                {p.per && <span className="ml-1 text-sm text-muted">{p.per}</span>}
              </p>
              <p className="mt-2 text-sm text-muted">{p.pitch}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2"><Check />{f}</li>
                ))}
              </ul>
              <Link href={p.href} className={`${p.highlight ? "btn" : "btn-quiet"} mt-6 w-full py-2.5`}>{p.cta}</Link>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="text-center text-2xl font-semibold sm:text-3xl">Questions</h2>
          <div className="mt-8 divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {f.q}
                  <span aria-hidden className="text-muted transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h2 className="text-2xl font-semibold sm:text-3xl">Give your best hours back to real work</h2>
        <p className="mt-3 text-muted">Connect Google Calendar and do your first check-in in under a minute.</p>
        <Link href="/login" className="btn mt-8 px-6 py-3 text-base">Start free with Google</Link>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted">
          <span>© {new Date().getFullYear()} Loadline</span>
          <span>Your check-ins are yours. We never sell data.</span>
        </div>
      </footer>
    </>
  );
}
