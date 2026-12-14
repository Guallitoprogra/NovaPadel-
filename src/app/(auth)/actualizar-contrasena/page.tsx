import { requireUser } from "@/lib/auth";
import { updatePasswordAction } from "../actions";
import { FormMessage } from "../form-message";
import { FormSubmit } from "../form-submit";

export const metadata = { title: "Actualizar contraseña" };

export default async function NewPasswordPage({ searchParams }: {
  searchParams: Promise<{ error?: string }>
}) {
  await requireUser("/actualizar-contrasena");
  const params = await searchParams;
  return <>
    <p className="eyebrow">TU CUENTA NOVA</p><h2>Elige tu nueva contraseña.</h2>
    <p className="muted">Después de guardarla, te pediremos iniciar sesión nuevamente.</p>
    <FormMessage error={params.error} />
    <form action={updatePasswordAction} className="auth-form">
      <label className="field">Nueva contraseña<input className="input" type="password" name="password" autoComplete="new-password" required minLength={12} maxLength={128} /></label>
      <label className="field">Repetir nueva contraseña<input className="input" type="password" name="password_confirmation" autoComplete="new-password" required minLength={12} maxLength={128} /></label>
      <FormSubmit>Guardar contraseña</FormSubmit>
    </form>
  </>;
}
