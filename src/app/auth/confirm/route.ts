import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/redirects";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  const next = type === "recovery"
    ? "/actualizar-contrasena"
    : safeNextPath(request.nextUrl.searchParams.get("next"), "/mi-cuenta");
  const supabase = await createServerSupabaseClient();

  if (supabase && tokenHash && tokenHash.length <= 4096 &&
      (type === "signup" || type === "email" || type === "recovery")) {
    try {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
      if (!error) {
        const response = NextResponse.redirect(new URL(next, request.url));
        response.headers.set("Cache-Control", "private, no-store");
        return response;
      }
    } catch {
      // Do not expose one-time tokens or raw provider errors.
    }
  }
  return NextResponse.redirect(new URL("/iniciar-sesion?error=invalid-link", request.url));
}
