"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";

export async function saveSettings(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login?mode=signin");
  const tz = String(form.get("timezone"));
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
  } catch {
    throw new Error("Unknown time zone");
  }
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: String(form.get("display_name") ?? "").trim() || null,
      timezone: tz,
      work_start: String(form.get("work_start")),
      work_end: String(form.get("work_end")),
      focus_block_minutes: Number(form.get("focus_block_minutes")),
      focus_blocks_per_day: Number(form.get("focus_blocks_per_day")),
      manager_email: String(form.get("manager_email") ?? "").trim() || null,
      share_alerts_with_manager: form.get("share_alerts_with_manager") === "on",
    })
    .eq("id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
  redirect("/today");
}
