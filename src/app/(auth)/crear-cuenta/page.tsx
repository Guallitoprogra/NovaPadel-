import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { safeNextPath } from "@/lib/redirects";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import { signUpAction } from "../actions";
import { AccessUnavailable, FormMessage } from "../form-message";
import { FormSubmit } from "../form-submit";

export const metadata = { title: "Crear cuenta" };

export default async function RegisterPage({ searchParams }: {
  searchParams: Promise<{ next?: string; error?: string }>
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getViewer()) redirect(next);
  const available = isSupabaseConfigured() && !!getSiteUrl();
  return <>
    <p className="eyebrow">FORMA PARTE DE NOVA</p>
    <h2>Tu próximo partido empieza aquí.</h2>
    <p className="muted">Crea tu perfil de jugador para reservar y encontrar partidos.</p>
    <AccessUnavailable available={available} />
    <FormMessage error={params.error} />
    <form action={signUpAction} className="auth-form">
      <input type="hidden" name="next" value={next} />
      <label className="field">Nombre completo<input className="input" type="text" name="full_name" autoComplete="name" required minLength={2} maxLength={80} disabled={!available} placeholder="Tu nombre" /></label>
      <label className="field">Correo electrónico<input className="input" type="email" name="email" autoComplete="email" required maxLength={254} disabled={!available} placeholder="tu@correo.com" /></label>
      <label className="field">Contraseña<input className="input" type="password" name="password" autoComplete="new-password" required minLength={12} maxLength={128} disabled={!available} aria-describedby="password-help" /></label>
      <p id="password-help" className="muted">Usa al menos 12 caracteres. Una frase larga es una buena opción.</p>
      <label className="field">Repetir contraseña<input className="input" type="password" name="password_confirmation" autoComplete="new-password" required minLength={12} maxLength={128} disabled={!available} /></label>
      <FormSubmit disabled={!available}>Crear mi cuenta</FormSubmit>
    </form>
    <p className="muted">Verificaremos tu correo antes de que puedas reservar.</p>
    <p className="muted">¿Ya tienes cuenta? <Link href={`/iniciar-sesion?next=${encodeURIComponent(next)}`} className="text-link">Inicia sesión</Link></p>
  </>;
}
