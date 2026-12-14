import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/session";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // The public header also reads the session. Refresh on every HTML route
    // before a Server Component can consume a refresh token without being able
    // to persist its replacement cookies. Static assets never need a session.
    "/((?!api/|_next/|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?|ttf|otf|css|js|map|webmanifest)$).*)",
  ],
};
