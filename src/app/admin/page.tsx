import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Administración", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();
  return <main id="contenido" className="page-shell"><div className="container">
    <div className="section-heading"><div><p className="eyebrow">PANEL PRIVADO</p><h1>Control Nova.</h1></div><Link className="button button-secondary" href="/mi-cuenta">Mi cuenta</Link></div>
    <section className="empty-state"><h2>La base está lista.</h2><p>Este espacio está reservado para la gestión de canchas, disponibilidad, fotografías y clientes. Estas herramientas se incorporarán en las siguientes etapas.</p><p>Las reservas y los pagos todavía funcionan en modo de prueba.</p></section>
  </div></main>;
}
