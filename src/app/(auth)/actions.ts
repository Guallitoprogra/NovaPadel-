"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/config";
import { safeNextPath } from "@/lib/redirects";
import { requireUser } from "@/lib/auth";

function text(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

function validEmail(email: string) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validPassword(password: string) {
  return password.length >= 12 && password.length <= 128;
}

function fail(path: string, error: string, next?: string): never {
  const params = new URLSearchParams({ error });
  if (next) params.set("next", safeNextPath(next));
  redirect(`${path}?${params.toString()}`);
}

export async function signInAction(form: FormData): Promise<void> {
  const next = safeNextPath(text(form, "next"));
  const email = text(form, "email").trim().toLowerCase();
  const password = text(form, "password");
  const supabase = await createServerSupabaseClient();
  if (!supabase) fail("/iniciar-sesion", "unavailable", next);
  if (!validEmail(email) || !password || password.length > 128) {
    fail("/iniciar-sesion", "credentials", next);
  }

  let accepted = false;
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    accepted = !error && !!data.user?.email_confirmed_at;
    if (!accepted && data.session) await supabase.auth.signOut();
  } catch {
    accepted = false;
  }
  if (!accepted) fail("/iniciar-sesion", "credentials", next);
  revalidatePath("/", "layout");
  redirect(next);
}

export async function signUpAction(form: FormData): Promise<void> {
  const next = safeNextPath(text(form, "next"));
  const fullName = text(form, "full_name").trim().replace(/\s+/g, " ");
  const email = text(form, "email").trim().toLowerCase();
  const password = text(form, "password");
  const confirmation = text(form, "password_confirmation");
  const siteUrl = getSiteUrl();
  const supabase = await createServerSupabaseClient();
  if (!supabase || !siteUrl) fail("/crear-cuenta", "unavailable", next);
  if (fullName.length < 2 || fullName.length > 80 || !validEmail(email)) {
    fail("/crear-cuenta", "details", next);
  }
  if (!validPassword(password) || password !== confirmation) {
    fail("/crear-cuenta", "password", next);
  }

  let failed = false;
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    failed = !!error;
    // Verification remains mandatory even if the provider was misconfigured
    // to issue a session immediately after sign-up.
    if (data.session) await supabase.auth.signOut();
  } catch {
    failed = true;
  }
  if (failed) fail("/crear-cuenta", "signup", next);
  redirect(`/iniciar-sesion?success=check-email&next=${encodeURIComponent(next)}`);
}

export async function requestPasswordResetAction(form: FormData): Promise<void> {
  const email = text(form, "email").trim().toLowerCase();
  const supabase = await createServerSupabaseClient();
  const siteUrl = getSiteUrl();
  if (!supabase || !siteUrl) fail("/recuperar-contrasena", "unavailable");
  if (!validEmail(email)) fail("/recuperar-contrasena", "details");

  try {
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteUrl}/auth/callback?next=/actualizar-contrasena`,
    });
  } catch {
    // The response must not disclose whether an address has an account.
  }
  redirect("/recuperar-contrasena?success=reset-requested");
}

export async function updatePasswordAction(form: FormData): Promise<void> {
  await requireUser("/actualizar-contrasena");
  const password = text(form, "password");
  if (!validPassword(password) || password !== text(form, "password_confirmation")) {
    fail("/actualizar-contrasena", "password");
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) fail("/actualizar-contrasena", "unavailable");
  let failed = false;
  try {
    const { error } = await supabase.auth.updateUser({ password });
    failed = !!error;
    if (!error) await supabase.auth.signOut({ scope: "global" });
  } catch {
    failed = true;
  }
  if (failed) fail("/actualizar-contrasena", "password-update");
  revalidatePath("/", "layout");
  redirect("/iniciar-sesion?success=password-updated");
}

export async function updateProfileAction(form: FormData): Promise<void> {
  const viewer = await requireUser("/mi-cuenta");
  const fullName = text(form, "full_name").trim().replace(/\s+/g, " ");
  if (fullName.length < 2 || fullName.length > 80) fail("/mi-cuenta", "details");
  const supabase = await createServerSupabaseClient();
  if (!supabase) fail("/mi-cuenta", "unavailable");
  let failed = false;
  try {
    const { data, error } = await supabase.from("profiles")
      .update({ full_name: fullName }).eq("id", viewer.user.id).select("id");
    failed = !!error || !data?.length;
  } catch {
    failed = true;
  }
  if (failed) fail("/mi-cuenta", "profile");
  revalidatePath("/mi-cuenta");
  redirect("/mi-cuenta?success=profile-updated");
}

export async function signOutAction(): Promise<void> {
  const supabase = await createServerSupabaseClient();
  let failed = false;
  if (supabase) {
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      failed = !!error;
    } catch {
      failed = true;
    }
  }
  if (failed) fail("/mi-cuenta", "signout");
  revalidatePath("/", "layout");
  redirect("/");
}
