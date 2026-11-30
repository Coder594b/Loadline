import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { createTeam, joinTeam, leaveTeam } from "./actions";

type Summary = { team_id: string; name: string; role: "member" | "manager"; member_count: number; min_report_size: number; invite_code: string | null };
type Trend = { week: string; contributors: number; avg_mood: number; avg_energy: number; avg_sleep: number; avg_workload: number; focus_kept: number; focus_skipped: number };
type Shared = { display_name: string | null; overload_level: string | null; overload_score: number | null };

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login?mode=signin");

  const { data: summaries } = await supabase.rpc("team_summary");
  const team = (summaries as Summary[] | null)?.[0];

  if (!team) {
    return (
      <div className="max-w-xl space-y-6">
        <h1 className="text-2xl font-semibold">Team</h1>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-over">{error}</p>}
        <form action={joinTeam} className="card space-y-3">
          <h2 className="font-medium">Join your team</h2>
          <input name="code" placeholder="Invite code" className="input" required />
          <button className="btn">Join</button>
        </form>
        <form action={createTeam} className="card space-y-3">
          <h2 className="font-medium">Start a team (for managers)</h2>
          <p className="text-sm text-muted">You&apos;ll see anonymous weekly trends once enough people check in. You never see anyone&apos;s answers.</p>
          <input name="name" placeholder="Team name" className="input" />
          <button className="btn">Create team</button>
        </form>
      </div>
    );
  }

  const isManager = team.role === "manager";
  const [{ data: trends }, { data: shared }] = isManager
    ? await Promise.all([supabase.rpc("team_trends", { p_weeks: 8 }), supabase.rpc("team_shared_alerts")])
    : [{ data: [] }, { data: [] }];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{team.name}</h1>
        <form action={leaveTeam}><button className="btn-quiet">Leave team</button></form>
      </div>
      <p className="text-sm text-muted">
        {team.member_count} member{team.member_count === 1 ? "" : "s"}. Trends appear for weeks where at least {team.min_report_size} people checked in.
        {isManager && team.invite_code && <> Invite code: <code className="rounded bg-white px-1.5 py-0.5 font-mono text-ink">{team.invite_code}</code></>}
      </p>

      {!isManager && (
        <div className="card text-sm text-muted">
          Your manager sees only anonymous weekly averages for the whole team. Your answers, notes and skips are never shown individually. You can choose to share your load level in Settings.
        </div>
      )}

      {isManager && (
        <>
          <section className="card overflow-x-auto">
            <h2 className="mb-3 font-medium">Weekly team trends</h2>
            {(trends as Trend[] | null)?.length ? (
              <table className="w-full text-sm">
                <thead className="text-left text-muted">
                  <tr><th className="py-1">Week of</th><th>People</th><th>Mood</th><th>Energy</th><th>Sleep</th><th>Workload</th><th>Focus kept / skipped</th></tr>
                </thead>
                <tbody>
                  {(trends as Trend[]).map((t) => (
                    <tr key={t.week} className="border-t border-line">
                      <td className="py-2">{t.week}</td><td>{t.contributors}</td><td>{t.avg_mood}</td><td>{t.avg_energy}</td>
                      <td>{t.avg_sleep}h</td><td>{t.avg_workload}</td><td>{t.focus_kept} / {t.focus_skipped}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-muted">Not enough check-ins yet. Trends show once {team.min_report_size} people check in during a week, so nobody can be singled out.</p>
            )}
          </section>
          <section className="card">
            <h2 className="mb-2 font-medium">People who chose to share their load</h2>
            {(shared as Shared[] | null)?.length ? (
              <ul className="text-sm">
                {(shared as Shared[]).map((s, i) => (
                  <li key={i} className="flex justify-between border-t border-line py-2">
                    <span>{s.display_name ?? "Team member"}</span><span className="text-muted">{s.overload_level ?? "no data"}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Nobody has turned on sharing. That&apos;s their choice.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
