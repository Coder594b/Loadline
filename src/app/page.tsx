import Link from "next/link";

const steps = [
  { title: "Check in in 20 seconds", body: "Mood, sleep, energy and workload. That's the sensor." },
  { title: "See overload coming", body: "Your score rises before you burn out, not after." },
  { title: "Your calendar fixes itself", body: "Loadline books focus blocks and breaks around your meetings on Google Calendar." },
];

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="space-y-4 pt-6">
        <h1 className="text-4xl font-semibold tracking-tight">Do your best work without running on empty.</h1>
        <p className="max-w-2xl text-lg text-muted">
          Loadline spots when your workload is getting too heavy and protects focus time on your calendar before it
          turns into a bad week.
        </p>
        <Link href="/login" className="btn">Start free with Google</Link>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {steps.map((s) => (
          <div key={s.title} className="card">
            <h2 className="font-medium">{s.title}</h2>
            <p className="mt-1 text-sm text-muted">{s.body}</p>
          </div>
        ))}
      </section>
      <section className="card text-sm text-muted">
        <strong className="text-ink">Your data stays yours.</strong> Managers only ever see anonymous team trends, and
        only for teams big enough that nobody can be singled out. Sharing your own alerts is off unless you turn it on.
      </section>
    </div>
  );
}
