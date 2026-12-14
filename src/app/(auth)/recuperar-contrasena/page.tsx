import Link from "next/link";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import { requestPasswordResetAction } from "../actions";
import { AccessUnavailable, FormMessage } from "../form-message";
import { FormSubmit } from "../form-submit";

export const metadata = { title: "Recuperar acceso" };

export default async function RecoveryPage({ searchParams }: {
  searchParams: Promise<{ error?: string; success?: string }>
}) {
  const params = await searchParams;
  const available = isSupabaseConfigured() && !!getSiteUrl();
  return <>
    <p className="eyebrow">VUELVE A LA CANCHA</p><h2>Recupera tu acceso.</h2>
    <p className="muted">Escribe tu correo y te enviaremos un enlace para cambiar tu contraseña.</p>
    <AccessUnavailable available={available} />
    <FormMessage error={params.error} success={params.success} />
    <form action={requestPasswordResetAction} className="auth-form">
      <label className="field">Correo electrónico<input className="input" type="email" name="email" autoComplete="email" required maxLength={254} disabled={!available} placeholder="tu@correo.com" /></label>
      <FormSubmit disabled={!available}>Enviar enlace</FormSubmit>
    </form>
    <Link href="/iniciar-sesion" className="text-link">Volver a iniciar sesión</Link>
  </>;
}
