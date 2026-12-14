import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { safeNextPath } from "@/lib/redirects";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { signInAction } from "../actions";
import { AccessUnavailable, FormMessage } from "../form-message";
import { FormSubmit } from "../form-submit";

export const metadata = { title: "Iniciar sesión" };

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ next?: string; error?: string; success?: string }>
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getViewer()) redirect(next);
  const available = isSupabaseConfigured();
  return <>
    <p className="eyebrow">BIENVENIDO A NOVA</p>
    <h2>Qué bueno verte de nuevo.</h2>
    <p className="muted">Inicia sesión para consultar y reservar tu próxima cancha.</p>
    <AccessUnavailable available={available} />
    <FormMessage error={params.error} success={params.success} />
    <form action={signInAction} className="auth-form">
      <input type="hidden" name="next" value={next} />
      <label className="field">Correo electrónico<input className="input" type="email" name="email" autoComplete="email" required maxLength={254} disabled={!available} placeholder="tu@correo.com" /></label>
      <label className="field">Contraseña<input className="input" type="password" name="password" autoComplete="current-password" required maxLength={128} disabled={!available} /></label>
      <Link href="/recuperar-contrasena" className="text-link">Olvidé mi contraseña</Link>
      <FormSubmit disabled={!available}>Iniciar sesión</FormSubmit>
    </form>
    <p className="muted">¿Primera vez en Nova? <Link href={`/crear-cuenta?next=${encodeURIComponent(next)}`} className="text-link">Crea tu cuenta</Link></p>
  </>;
}
