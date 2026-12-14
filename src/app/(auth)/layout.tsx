import Link from "next/link";

export const metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <main id="contenido" className="auth-page">
    <aside className="auth-story">
      <p className="eyebrow">TU COMUNIDAD. TU CANCHA.</p>
      <h1>El juego<br />nos reúne.</h1>
      <p>Tu cuenta Nova te conecta con las canchas y los jugadores de nuestra comunidad.</p>
      <Link href="/" className="text-link">Conocer Nova Pádel</Link>
    </aside>
    <section className="auth-form-panel">{children}</section>
  </main>;
}
