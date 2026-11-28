import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (!code) return NextResponse.redirect(`${origin}/login?error=Missing+sign-in+code`);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.session) {
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(error?.message ?? "Sign-in failed")}`);
  }

  // Supabase does not keep Google's refresh token, so we store it (server-only table).
  const refresh = data.session.provider_refresh_token;
  if (refresh) {
    await createAdminClient()
      .from("google_tokens")
      .upsert({ user_id: data.session.user.id, refresh_token: refresh, updated_at: new Date().toISOString() });
  }

  return NextResponse.redirect(`${origin}/today`);
}
