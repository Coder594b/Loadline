import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { planForUser } from "@/lib/plan";
import { env } from "@/lib/env";

export const maxDuration = 60;

// Vercel Cron calls this every weekday morning. It plans the coming days for everyone
// who connected Google Calendar.
export async function GET(request: NextRequest) {
  if (request.headers.get("authorization") !== `Bearer ${env.cronSecret()}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { data: users } = await createAdminClient().from("google_tokens").select("user_id");
  const results: Record<string, string> = {};
  for (const u of users ?? []) {
    try {
      const r = await planForUser(u.user_id);
      results[u.user_id] = `created ${r.created}`;
    } catch (e) {
      results[u.user_id] = `error: ${(e as Error).message}`;
    }
  }
  return NextResponse.json({ planned: Object.keys(results).length, results });
}
