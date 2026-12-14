import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/redirects";

export const getViewer = cache(async () => {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user || !data.user.email_confirmed_at) return null;

    const [profileResult, roleResult] = await Promise.all([
      supabase.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", data.user.id).maybeSingle(),
    ]);

    return {
      user: data.user,
      profile: profileResult.error ? null : profileResult.data as { full_name: string } | null,
      role: !roleResult.error && roleResult.data?.role === "administrador"
        ? "administrador" as const
        : "cliente" as const,
    };
  } catch {
    return null;
  }
});

export async function requireUser(nextPath = "/reservas") {
  const viewer = await getViewer();
  if (!viewer) {
    redirect(`/iniciar-sesion?next=${encodeURIComponent(safeNextPath(nextPath))}`);
  }
  return viewer;
}

export async function requireAdmin() {
  const viewer = await requireUser("/admin");
  if (viewer.role !== "administrador") redirect("/mi-cuenta");
  return viewer;
}
