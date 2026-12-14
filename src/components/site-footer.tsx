import Link from "next/link";
import { Camera } from "lucide-react";
import { site } from "@/lib/site";

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="container footer-main"><div><Link className="footer-wordmark" href="/">NOVA PÁDEL<span>EL JUEGO NOS REÚNE.</span></Link><p>Pádel y pickleball en Quetzaltenango.</p></div><div><span className="footer-label">ENCUÉNTRANOS</span><p>{site.address}<br/>{site.city}, {site.country}</p><a href={site.waze} target="_blank" rel="noopener noreferrer" className="text-link">Cómo llegar con Waze</a></div><div><span className="footer-label">HABLEMOS</span><a href={site.phoneHref}>{site.phone}</a><a href={site.instagram} target="_blank" rel="noopener noreferrer"><Camera size={17} aria-hidden="true" /> @novapadel.gt</a></div></div>
    <div className="container footer-bottom"><span>© {new Date().getFullYear()} Nova Pádel.</span><span>Hecho para encontrarnos en la cancha.</span><Link href="/iniciar-sesion">Acceso a tu cuenta</Link></div>
  </footer>;
}
