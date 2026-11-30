"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteEvent, getAccessToken } from "@/lib/google";
import { refreshScore } from "@/lib/data";
import { planForUser } from "@/lib/plan";
import { countSkips } from "@/lib/data";

const num = (f: FormData, k: string) => Number(f.get(k));

export async function saveCheckin(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login?mode=signin");
  const { error } = await supabase.from("checkins").upsert(
    {
      user_id: user.id,
      day: String(form.get("day")),
      mood: num(form, "mood"),
      energy: num(form, "energy"),
      sleep_hours: num(form, "sleep_hours"),
      workload: num(form, "workload"),
      note: String(form.get("note") ?? "").slice(0, 500) || null,
    },
    { onConflict: "user_id,day" },
  );
  if (error) throw new Error(error.message);
  await refreshScore(supabase, user.id);
  revalidatePath("/today");
}

export async function setBlockStatus(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login?mode=signin");
  const id = String(form.get("id"));
  const status = form.get("status") === "skipped" ? "skipped" : "kept";

  const { data: block } = await supabase
    .from("focus_blocks")
    .select("id, google_event_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();
  if (!block) return;

  await supabase
    .from("focus_blocks")
    .update({ status, skipped_at: status === "skipped" ? new Date().toISOString() : null })
    .eq("id", id);

  // Skipping frees the time on the calendar too.
  if (status === "skipped" && block.google_event_id) {
    const { data: token } = await createAdminClient()
      .from("google_tokens")
      .select("refresh_token")
      .eq("user_id", user.id)
      .single();
    if (token) await deleteEvent(await getAccessToken(token.refresh_token), block.google_event_id);
  }
  await refreshScore(supabase, user.id);
  revalidatePath("/today");
}

export async function planNow() {
  const { user } = await requireUser();
  if (!user) redirect("/login?mode=signin");
  await planForUser(user.id);
  revalidatePath("/today");
}

export async function recordManagerMessage() {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login?mode=signin");
  await supabase.from("manager_messages").insert({ user_id: user.id, skips_at_send: await countSkips(supabase, user.id) });
  revalidatePath("/today");
}
