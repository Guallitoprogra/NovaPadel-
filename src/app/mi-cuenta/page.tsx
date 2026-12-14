import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { signOutAction, updateProfileAction } from "@/app/(auth)/actions";
import { FormMessage } from "@/app/(auth)/form-message";
import { FormSubmit } from "@/app/(auth)/form-submit";

export const metadata = { title: "Mi cuenta", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<{ error?: string; success?: string }>
}) {
  const viewer = await requireUser("/mi-cuenta");
  const params = await searchParams;
  const name = viewer.profile?.full_name ?? "";
  return <main id="contenido" className="page-shell account-page"><div className="container">
    <div className="section-heading"><div><p className="eyebrow">MI NOVA</p><h1>Tu espacio en la comunidad.</h1></div>
      <form action={signOutAction}><button className="button button-secondary" type="submit">Cerrar sesión</button></form>
    </div>
    <FormMessage error={params.error} success={params.success} />
    <section className="account-profile">
      <h2>Mi perfil</h2>
      <p className="muted">Tu cuenta está verificada y lista para acceder al área de jugadores.</p>
      <form action={updateProfileAction} className="auth-form">
        <label className="field">Nombre completo<input className="input" name="full_name" autoComplete="name" required minLength={2} maxLength={80} defaultValue={name} /></label>
        <label className="field">Correo electrónico<input className="input" type="email" value={viewer.user.email ?? ""} readOnly /></label>
        <FormSubmit>Guardar perfil</FormSubmit>
      </form>
      <Link href="/actualizar-contrasena" className="text-link">Cambiar contraseña</Link>
    </section>
    <section className="account-links">
      <h2>Vuelve a la cancha.</h2>
      <p className="muted">Explora los horarios de prueba y los partidos de la comunidad.</p>
      <div className="button-row"><Link className="button button-primary" href="/reservas">Reservar cancha</Link><Link className="button button-secondary" href="/partidos">Ver partidos abiertos</Link></div>
      {viewer.role === "administrador" && <p><Link className="text-link" href="/admin">Abrir administración</Link></p>}
    </section>
  </div></main>;
}
