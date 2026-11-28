import { GoogleButton } from "./google-button";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-semibold">Sign in to Loadline</h1>
      <p className="text-sm text-muted">
        Loadline signs you in with Google and asks to manage events on your calendar, so it can add focus blocks and
        breaks. It never reads event descriptions or attendees&apos; details beyond your own reply status.
      </p>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-over">{error}</p>}
      <GoogleButton />
    </div>
  );
}
