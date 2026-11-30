import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import type { Profile } from "@/lib/data";
import { saveSettings } from "./actions";
import { TimezoneDefault } from "./timezone-default";

export default async function SettingsPage() {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login?mode=signin");
  const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  if (!p) redirect("/login?mode=signin");

  return (
    <form action={saveSettings} className="card max-w-xl space-y-4">
      <h1 className="text-xl font-semibold">Settings</h1>
      <label className="block">
        <span className="label">Your name</span>
        <input name="display_name" defaultValue={p.display_name ?? ""} className="input" />
      </label>
      <label className="block">
        <span className="label">Time zone</span>
        <input name="timezone" id="timezone" defaultValue={p.timezone} className="input" />
        <TimezoneDefault current={p.timezone} />
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <span className="label">Workday starts</span>
          <input type="time" name="work_start" defaultValue={p.work_start.slice(0, 5)} className="input" />
        </label>
        <label className="block">
          <span className="label">Workday ends</span>
          <input type="time" name="work_end" defaultValue={p.work_end.slice(0, 5)} className="input" />
        </label>
        <label className="block">
          <span className="label">Focus block length (minutes)</span>
          <input type="number" name="focus_block_minutes" min={25} max={240} step={5} defaultValue={p.focus_block_minutes} className="input" />
        </label>
        <label className="block">
          <span className="label">Focus blocks per day</span>
          <input type="number" name="focus_blocks_per_day" min={0} max={4} defaultValue={p.focus_blocks_per_day} className="input" />
        </label>
      </div>
      <label className="block">
        <span className="label">Manager&apos;s email (optional)</span>
        <input type="email" name="manager_email" defaultValue={p.manager_email ?? ""} className="input" />
        <span className="mt-1 block text-xs text-muted">Only used to pre-fill a message that you choose to send yourself.</span>
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="share_alerts_with_manager" defaultChecked={p.share_alerts_with_manager} className="mt-1" />
        <span>
          Share my load level with my team&apos;s manager.
          <span className="block text-xs text-muted">Off by default. Your check-in answers and notes are never shared, only the level.</span>
        </span>
      </label>
      <button className="btn">Save</button>
    </form>
  );
}
