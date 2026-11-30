"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";

async function call(fn: string, args?: Record<string, unknown>) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login?mode=signin");
  const { error } = await supabase.rpc(fn, args);
  if (error) redirect(`/team?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/team");
}

export async function createTeam(form: FormData) {
  await call("create_team", { p_name: String(form.get("name") ?? "").trim() || "My team" });
}
export async function joinTeam(form: FormData) {
  await call("join_team", { p_code: String(form.get("code") ?? "") });
}
export async function leaveTeam() {
  await call("leave_team");
}
