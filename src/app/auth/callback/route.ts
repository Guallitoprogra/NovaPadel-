import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/redirects";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNextPath(request.nextUrl.searchParams.get("next"), "/mi-cuenta");
  const supabase = await createServerSupabaseClient();
  if (supabase && code && code.length <= 4096) {
    try {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const response = NextResponse.redirect(new URL(next, request.url));
        response.headers.set("Cache-Control", "private, no-store");
        return response;
      }
    } catch {
      // Tokens and provider error details must never enter URLs or logs.
    }
  }
  return NextResponse.redirect(new URL("/iniciar-sesion?error=invalid-link", request.url));
}
